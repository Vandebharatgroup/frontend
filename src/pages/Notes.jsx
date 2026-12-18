import { useEffect, useState } from "react";
import { fmtDate } from "../api.js";
import { NotesService } from "../services/notes.service.js";
import { PageHeader, Modal, Empty, SearchInput, StatCard } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Plus, Pencil, Trash2, X, GripVertical } from "lucide-react";

const newItem = () => ({ id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, text: "", struck: false });
const empty = () => ({ title: "", items: [newItem()] });

const CARD_COLORS = [
  "bg-amber-50 border-amber-200",
  "bg-sky-50 border-sky-200",
  "bg-emerald-50 border-emerald-200",
  "bg-rose-50 border-rose-200",
  "bg-violet-50 border-violet-200",
];

export default function Notes() {
  const [list, setList] = useState([]);
  const [modal, setModal] = useState(null);
  const [q, setQ] = useState("");
  const toast = useToast();
  const confirm = useConfirm();

  const load = () => NotesService.getAll().then((d) => setList([...d].reverse()));
  useEffect(() => { load(); }, []);

  const filtered = list.filter((n) =>
    !q || [n.title, ...(n.items || []).map((i) => i.text)].join(" ").toLowerCase().includes(q.toLowerCase())
  );

  const save = async () => {
    if (!modal.title.trim()) return toast.error("Give the note a title");
    const items = modal.items.filter((i) => i.text.trim() !== "");
    if (items.length === 0) return toast.error("Add at least one item");
    try {
      const payload = { title: modal.title, items };
      if (modal.id) await NotesService.update(modal.id, payload);
      else await NotesService.create(payload);
      toast.success(modal.id ? "Note updated" : "Note added");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
  };

  const remove = async (id) => {
    if (await confirm("Delete this note? This cannot be undone.")) {
      await NotesService.remove(id); toast.success("Note deleted"); load();
    }
  };

  const toggleItemStrike = async (note, itemId) => {
    const items = note.items.map((i) => (i.id === itemId ? { ...i, struck: !i.struck } : i));
    setList((l) => l.map((n) => (n.id === note.id ? { ...n, items } : n)));
    await NotesService.update(note.id, { title: note.title, items });
  };

  const updateModalItem = (id, text) => {
    setModal((m) => ({ ...m, items: m.items.map((i) => (i.id === id ? { ...i, text } : i)) }));
  };
  const addModalItem = () => setModal((m) => ({ ...m, items: [...m.items, newItem()] }));
  const removeModalItem = (id) => setModal((m) => ({ ...m, items: m.items.filter((i) => i.id !== id) }));

  return (
    <div>
      <PageHeader title="Notes" action={<button className="btn-primary" onClick={() => setModal(empty())}><Plus size={16} />Add Note</button>} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Notes" value={list.length} />
      </div>
      <SearchInput value={q} onChange={setQ} placeholder="Search notes..." />

      {filtered.length === 0 ? (
        <Empty text={q ? "No notes match your search." : "No notes yet. Add your first one."} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((n, i) => (
            <div key={n.id} className={`card border ${CARD_COLORS[i % CARD_COLORS.length]} flex flex-col`}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-slate-800 break-words">{n.title}</h3>
                <div className="flex items-center gap-1 shrink-0">
                  <button title="Edit" onClick={() => setModal({ ...n, items: n.items.length ? n.items : [newItem()] })} className="text-slate-400 hover:text-blue-600 p-1">
                    <Pencil size={15} />
                  </button>
                  <button title="Delete" onClick={() => remove(n.id)} className="text-slate-400 hover:text-red-600 p-1">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <ul className="mt-2 space-y-1.5">
                {(n.items || []).map((it) => (
                  <li key={it.id} className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={!!it.struck}
                      onChange={() => toggleItemStrike(n, it.id)}
                      className="mt-0.5 accent-blue-600 cursor-pointer"
                    />
                    <span className={`break-words ${it.struck ? "line-through text-slate-400" : "text-slate-700"}`}>
                      {it.text}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="text-xs text-slate-400 mt-3 pt-2 border-t border-slate-200/70">
                {fmtDate(n.updatedAt || n.createdAt)}
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <Modal title={modal.id ? "Edit Note" : "Add Note"} onClose={() => setModal(null)}>
          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="label">Title</label>
              <input className="input" value={modal.title} onChange={(e) => setModal({ ...modal, title: e.target.value })} autoFocus />
            </div>
            <div>
              <label className="label">Items</label>
              <div className="space-y-2">
                {modal.items.map((it, idx) => (
                  <div key={it.id} className="flex items-center gap-2">
                    <GripVertical size={14} className="text-slate-300 shrink-0" />
                    <input
                      type="checkbox"
                      checked={!!it.struck}
                      onChange={() => setModal((m) => ({ ...m, items: m.items.map((i) => (i.id === it.id ? { ...i, struck: !i.struck } : i)) }))}
                      className="accent-blue-600 cursor-pointer shrink-0"
                    />
                    <input
                      className={`input ${it.struck ? "line-through text-slate-400" : ""}`}
                      value={it.text}
                      placeholder={`Item ${idx + 1}`}
                      onChange={(e) => updateModalItem(it.id, e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addModalItem(); } }}
                    />
                    <button
                      type="button"
                      onClick={() => removeModalItem(it.id)}
                      disabled={modal.items.length === 1}
                      className="text-slate-400 hover:text-red-600 p-1 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" className="btn-secondary mt-2 text-sm" onClick={addModalItem}>
                <Plus size={14} />Add item
              </button>
            </div>
          </div>
          <button className="btn-primary w-full justify-center mt-4" onClick={save}>Save</button>
        </Modal>
      )}
    </div>
  );
}
