import { useEffect, useMemo, useState } from "react";
import { fmtDate } from "../api.js";
import { CategoriesService } from "../services/categories.service.js";
import { PageHeader, Modal, Empty, Pagination, usePagination, SearchInput, StatCard } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Plus, Trash2, Pencil } from "lucide-react";

export default function Categories() {
  const [list, setList] = useState([]);
  const [modal, setModal] = useState(null); // {name}
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState("");
  const load = () => CategoriesService.getAll().then(setList);
  useEffect(() => { load(); }, []);
  const filtered = useMemo(() => list.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase())), [list, q]);
  const { page, setPage, totalPages, pageItems, total, start } = usePagination(filtered);

  const save = async () => {
    if (!modal.name?.trim()) return;
    try {
      if (modal.id) await CategoriesService.update(modal.id, { name: modal.name });
      else await CategoriesService.create({ name: modal.name });
      toast.success(modal.id ? "Category updated" : "Category added");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
  };
  const remove = async (id) => {
    if (await confirm("Delete this category? This cannot be undone.")) {
      await CategoriesService.remove(id); toast.success("Category deleted"); load();
    }
  };

  return (
    <div>
      <PageHeader title="Product Categories" action={
        <button className="btn-primary" onClick={() => setModal({ name: "" })}><Plus size={16} />Add Category</button>
      } />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Categories" value={list.length} />
      </div>
      <SearchInput value={q} onChange={setQ} placeholder="Search categories..." />
      <div className="card overflow-x-auto">
        {filtered.length === 0 ? <Empty text="No categories found." /> : (
          <>
            <table className="data-table">
              <thead><tr><th>Name</th><th className="hidden sm:table-cell">Created</th><th></th></tr></thead>
              <tbody>
                {pageItems.map((c) => (
                  <tr key={c.id}>
                    <td className="font-medium">{c.name}</td>
                    <td className="hidden sm:table-cell">{fmtDate(c.createdAt)}</td>
                    <td className="text-right">
                      <button className="text-slate-400 hover:text-brand-600 mr-2" onClick={() => setModal(c)}><Pencil size={15} /></button>
                      <button className="text-slate-400 hover:text-red-600" onClick={() => remove(c.id)}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} total={total} pageSize={10} start={start} />
          </>
        )}
      </div>
      {modal && (
        <Modal title={modal.id ? "Edit Category" : "Add Category"} onClose={() => setModal(null)}>
          <label className="label">Category Name</label>
          <input className="input mb-4" value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} autoFocus />
          <button className="btn-primary w-full justify-center" onClick={save}>Save</button>
        </Modal>
      )}
    </div>
  );
}
