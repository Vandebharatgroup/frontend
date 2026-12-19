import { useEffect, useMemo, useState } from "react";
import { money, fmtDate } from "../api.js";
import { ExpensesService } from "../services/expenses.service.js";
import { PageHeader, Modal, Empty, StatCard, Pagination, usePagination, SearchInput, DatePresetBar, datePreset } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Plus, Trash2 } from "lucide-react";

const CATS = ["Shop Rent", "Electricity", "Internet", "Staff Salary", "Transportation", "Maintenance", "Repair Expenses", "Marketing", "Miscellaneous"];
const empty = { name: "", category: "Shop Rent", amount: 0, date: new Date().toISOString().slice(0, 10), paymentMethod: "Cash", paidFrom: "Cash", description: "" };

export default function Expenses() {
  const [list, setList] = useState([]);
  const [modal, setModal] = useState(null);
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const toast = useToast();
  const confirm = useConfirm();

  const load = () => ExpensesService.getAll().then((d) => setList([...d].reverse()));
  useEffect(() => { load(); }, []);
  const pickPreset = (key) => { const { from: f, to: t } = datePreset(key); setFrom(f); setTo(t); };
  const dateFiltered = useMemo(() => list.filter((e) => (!from || e.date >= from) && (!to || e.date <= to)), [list, from, to]);
  const filtered = useMemo(() => dateFiltered.filter((e) =>
    !q || [e.name, e.category].join(" ").toLowerCase().includes(q.toLowerCase())
  ), [dateFiltered, q]);

  const byCategory = useMemo(() => {
    const m = {};
    dateFiltered.forEach((e) => { m[e.category] = (m[e.category] || 0) + Number(e.amount); });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [dateFiltered]);

  const total = dateFiltered.reduce((s, e) => s + Number(e.amount), 0);
  const { page, setPage, totalPages, pageItems, total: totalCount, start } = usePagination(filtered);

  const save = async () => {
    if (!modal.name || !modal.amount) return;
    try {
      await ExpensesService.create(modal);
      toast.success("Expense added");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
  };
  const remove = async (id) => {
    if (await confirm("Delete this expense? This cannot be undone.")) {
      await ExpensesService.remove(id); toast.success("Expense deleted"); load();
    }
  };

  return (
    <div>
      <PageHeader title="Business Expenses" action={<button className="btn-primary" onClick={() => setModal({ ...empty })}><Plus size={16} />Add Expense</button>} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Expenses" value={money(total)} color="red" />
        <StatCard label="Entries" value={list.length} />
        <StatCard label="Top Category" value={byCategory[0]?.[0] || "-"} hint={byCategory[0] ? money(byCategory[0][1]) : ""} />
      </div>
      <div className="card mb-4 flex flex-wrap items-end gap-3">
        <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <DatePresetBar onPick={pickPreset} />
      </div>
      <SearchInput value={q} onChange={setQ} placeholder="Search expenses..." />
      <div className="card overflow-x-auto">
        {filtered.length === 0 ? <Empty text="No expenses found." /> : (
          <>
            <table className="data-table">
              <thead><tr><th>Name</th><th>Category</th><th>Description</th><th>Date</th><th>Amount</th><th>Method</th><th></th></tr></thead>
              <tbody>
                {pageItems.map((e) => (
                  <tr key={e.id}>
                    <td>{e.name}</td><td>{e.category}</td><td>{e.description || "-"}</td><td>{fmtDate(e.date)}</td><td>{money(e.amount)}</td><td>{e.paymentMethod}</td>
                    <td><button onClick={() => remove(e.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} total={totalCount} pageSize={10} start={start} />
          </>
        )}
      </div>

      {modal && (
        <Modal title="Add Expense" onClose={() => setModal(null)}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="col-span-2"><label className="label">Expense Name</label><input className="input" value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} /></div>
            <div><label className="label">Category</label>
              <select className="input" value={modal.category} onChange={(e) => setModal({ ...modal, category: e.target.value, name: e.target.value })}>
                {CATS.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div><label className="label">Amount</label><input type="number" className="input" value={modal.amount} onChange={(e) => setModal({ ...modal, amount: +e.target.value })} /></div>
            <div><label className="label">Date</label><input type="date" className="input" value={modal.date} onChange={(e) => setModal({ ...modal, date: e.target.value })} /></div>
            <div><label className="label">Payment Method</label>
              <select className="input" value={modal.paymentMethod} onChange={(e) => setModal({ ...modal, paymentMethod: e.target.value })}>
                {["Cash", "UPI", "Bank Transfer"].map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div className="col-span-2"><label className="label">Description</label><input className="input" value={modal.description} onChange={(e) => setModal({ ...modal, description: e.target.value })} /></div>
          </div>
          <button className="btn-primary w-full justify-center mt-4" onClick={save}>Save</button>
        </Modal>
      )}
    </div>
  );
}
