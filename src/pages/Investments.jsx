import { useEffect, useMemo, useState } from "react";
import { money, fmtDate } from "../api.js";
import { InvestmentsService } from "../services/investments.service.js";
import { PageHeader, Modal, Empty, StatCard, Pagination, usePagination, DatePresetBar, datePreset } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Plus, Trash2 } from "lucide-react";

const empty = { amount: 0, personName: "", date: new Date().toISOString().slice(0, 10), paymentMethod: "Cash", note: "" };

export default function Investments() {
  const [list, setList] = useState([]);
  const [modal, setModal] = useState(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const toast = useToast();
  const confirm = useConfirm();

  const load = () => InvestmentsService.getAll().then((d) => setList([...d].reverse()));
  useEffect(() => { load(); }, []);
  const pickPreset = (key) => { const { from: f, to: t } = datePreset(key); setFrom(f); setTo(t); };
  const filtered = useMemo(() => list.filter((i) => (!from || i.date >= from) && (!to || i.date <= to)), [list, from, to]);
  const total = filtered.reduce((s, i) => s + Number(i.amount), 0);
  const { page, setPage, totalPages, pageItems, total: totalCount, start } = usePagination(filtered);

  const save = async () => {
    if (!modal.amount || Number(modal.amount) <= 0) return toast.error("Amount is required");
    try {
      await InvestmentsService.create(modal);
      toast.success("Investment added");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
  };
  const remove = async (id) => {
    if (await confirm("Delete this investment entry? This cannot be undone.")) {
      await InvestmentsService.remove(id); toast.success("Investment deleted"); load();
    }
  };

  return (
    <div>
      <PageHeader title="Investment" action={<button className="btn-primary" onClick={() => setModal({ ...empty })}><Plus size={16} />Add Investment</button>} />
      <p className="text-xs text-slate-400 -mt-2 mb-5">
        Capital the owner puts into (or withdraws from) the business - e.g. to fund expenses or purchases.
        This adds to Cash in Hand / Bank Balance but is never counted as revenue or profit.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
        <StatCard label="Total Investment" value={money(total)} color="blue" />
        <StatCard label="Entries" value={filtered.length} />
      </div>
      <div className="card mb-4 flex flex-wrap items-end gap-3">
        <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <DatePresetBar onPick={pickPreset} />
      </div>
      <div className="card overflow-x-auto">
        {filtered.length === 0 ? <Empty text="No investment entries found." /> : (
          <>
            <table className="data-table">
              <thead><tr><th>Date</th><th>Person</th><th>Amount</th><th>Method</th><th>Note</th><th></th></tr></thead>
              <tbody>
                {pageItems.map((i) => (
                  <tr key={i.id}>
                    <td>{fmtDate(i.date)}</td><td>{i.personName || "-"}</td><td>{money(i.amount)}</td><td>{i.paymentMethod}</td><td>{i.note || "-"}</td>
                    <td><button onClick={() => remove(i.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} total={totalCount} pageSize={10} start={start} />
          </>
        )}
      </div>

      {modal && (
        <Modal title="Add Investment" onClose={() => setModal(null)}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="label">Amount (₹) <span className="text-red-500">*</span></label><input type="number" className="input" value={modal.amount} onChange={(e) => setModal({ ...modal, amount: +e.target.value })} /></div>
            <div><label className="label">Person Name</label><input className="input" value={modal.personName} onChange={(e) => setModal({ ...modal, personName: e.target.value })} /></div>
            <div><label className="label">Date</label><input type="date" className="input" value={modal.date} onChange={(e) => setModal({ ...modal, date: e.target.value })} /></div>
            <div><label className="label">Payment Method</label>
              <select className="input" value={modal.paymentMethod} onChange={(e) => setModal({ ...modal, paymentMethod: e.target.value })}>
                {["Cash", "UPI", "Card", "Bank Transfer"].map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div className="col-span-2"><label className="label">Note</label><input className="input" value={modal.note} onChange={(e) => setModal({ ...modal, note: e.target.value })} /></div>
          </div>
          <button className="btn-primary w-full justify-center mt-4" onClick={save}>Save</button>
        </Modal>
      )}
    </div>
  );
}
