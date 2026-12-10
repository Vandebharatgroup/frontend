import { useEffect, useMemo, useState } from "react";
import { money, fmtDate } from "../api.js";
import { RepairsService } from "../services/repairs.service.js";
import { CustomersService } from "../services/customers.service.js";
import { ProductsService } from "../services/products.service.js";
import { PageHeader, Modal, Empty, Badge, Pagination, usePagination, SearchInput } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Plus, Wrench, Pencil, Trash2 } from "lucide-react";

const STATUSES = ["Received", "Diagnosing", "Waiting for Parts", "Repairing", "Ready for Delivery", "Delivered", "Cancelled"];
const statusColor = (s) => s === "Delivered" ? "green" : s === "Cancelled" ? "red" : s === "Ready for Delivery" ? "blue" : "amber";

const empty = { customerId: "", brand: "", model: "", imei: "", color: "", deviceCondition: "", reportedProblem: "", accessoriesReceived: "", estimatedCost: 0, serviceCharge: 0, advancePayment: 0, assignedTechnician: "", expectedDeliveryDate: "" };

export default function Repairs() {
  const [list, setList] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [modal, setModal] = useState(null);
  const [view, setView] = useState(null);
  const [partForm, setPartForm] = useState({ productId: "", qty: 1 });
  const toast = useToast();
  const confirm = useConfirm();

  const [q, setQ] = useState("");
  const load = () => RepairsService.getAll().then((d) => setList([...d].reverse()));
  useEffect(() => { load(); CustomersService.getAll().then(setCustomers); ProductsService.getAll().then(setProducts); }, []);
  const filtered = useMemo(() => list.filter((r) =>
    !q || [r.repairId, r.customerName, r.brand, r.model, r.reportedProblem].join(" ").toLowerCase().includes(q.toLowerCase())
  ), [list, q]);
  const { page, setPage, totalPages, pageItems, total, start } = usePagination(filtered);

  const save = async () => {
    try {
      if (modal.id) {
        await RepairsService.update(modal.id, modal);
        toast.success("Repair job updated");
      } else {
        const customer = customers.find((c) => c.id === modal.customerId);
        await RepairsService.create({ ...modal, customerName: customer?.name, phone: customer?.phone, email: customer?.email, finalCost: modal.serviceCharge });
        toast.success("Repair job created");
      }
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
  };

  const remove = async (r) => {
    if (r.advancePayment > 0) {
      toast.error("Cannot delete a repair job that already has an advance payment recorded against it");
      return;
    }
    if (!(await confirm("Delete this repair job? Any spare parts used will be restored to stock. This cannot be undone.", "Confirm Delete"))) return;
    try {
      await RepairsService.remove(r.id);
      toast.success("Repair job deleted and parts stock restored");
      load();
    } catch (e) { toast.error(e.message); }
  };

  const updateStatus = async (rep, status) => {
    await RepairsService.updateStatus(rep.id, status);
    toast.success(`Status updated to "${status}"`);
    load(); if (view) setView({ ...view, status });
  };

  const addPart = async () => {
    try {
      const updated = await RepairsService.addPart(view.id, partForm);
      toast.success("Part added to repair job");
      setView(updated); setPartForm({ productId: "", qty: 1 }); load();
    } catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <PageHeader title="Mobile Repair Management" action={<button className="btn-primary" onClick={() => setModal({ ...empty })}><Plus size={16} />New Repair Job</button>} />
      <SearchInput value={q} onChange={setQ} placeholder="Search repair ID, customer, device, problem..." />
      <div className="card overflow-x-auto">
        {filtered.length === 0 ? <Empty text="No repair jobs found." /> : (
          <>
            <table className="data-table">
              <thead><tr><th>Repair ID</th><th>Customer</th><th>Device</th><th>Problem</th><th>Technician</th><th>Cost</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {pageItems.map((r) => (
                  <tr key={r.id} className="cursor-pointer" onClick={() => setView(r)}>
                    <td className="font-medium text-brand-600">{r.repairId}</td>
                    <td>{r.customerName}</td>
                    <td>{r.brand} {r.model}</td>
                    <td>{r.reportedProblem}</td>
                    <td>{r.assignedTechnician}</td>
                    <td>{money(r.finalCost)}</td>
                    <td><Badge text={r.status} color={statusColor(r.status)} /></td>
                    <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <button className="text-slate-400 hover:text-brand-600 mr-2" title="Edit" onClick={() => setModal({ ...empty, ...r })}><Pencil size={15} /></button>
                      {r.advancePayment > 0 ? (
                        <span className="text-slate-300" title="Cannot delete - advance payment already recorded"><Trash2 size={15} /></span>
                      ) : (
                        <button className="text-slate-400 hover:text-red-600" title="Delete" onClick={() => remove(r)}><Trash2 size={15} /></button>
                      )}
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
        <Modal title={modal.id ? "Edit Repair Job" : "New Repair Job"} onClose={() => setModal(null)} wide>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="col-span-2"><label className="label">Customer</label>
              <select className="input" disabled={!!modal.id} value={modal.customerId} onChange={(e) => setModal({ ...modal, customerId: e.target.value })}>
                <option value="">Select</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>)}
              </select>
              {modal.id && <p className="text-xs text-slate-400 mt-1">Customer can't be changed after the job is created.</p>}
            </div>
            <div><label className="label">Brand</label><input className="input" value={modal.brand} onChange={(e) => setModal({ ...modal, brand: e.target.value })} /></div>
            <div><label className="label">Model</label><input className="input" value={modal.model} onChange={(e) => setModal({ ...modal, model: e.target.value })} /></div>
            <div><label className="label">IMEI</label><input className="input" value={modal.imei} onChange={(e) => setModal({ ...modal, imei: e.target.value })} /></div>
            <div><label className="label">Color</label><input className="input" value={modal.color} onChange={(e) => setModal({ ...modal, color: e.target.value })} /></div>
            <div className="col-span-2"><label className="label">Reported Problem</label><input className="input" value={modal.reportedProblem} onChange={(e) => setModal({ ...modal, reportedProblem: e.target.value })} /></div>
            <div><label className="label">Accessories Received</label><input className="input" value={modal.accessoriesReceived} onChange={(e) => setModal({ ...modal, accessoriesReceived: e.target.value })} /></div>
            <div><label className="label">Assigned Technician</label><input className="input" value={modal.assignedTechnician} onChange={(e) => setModal({ ...modal, assignedTechnician: e.target.value })} /></div>
            <div><label className="label">Service Charge</label><input type="number" className="input" value={modal.serviceCharge} onChange={(e) => setModal({ ...modal, serviceCharge: +e.target.value })} /></div>
            <div><label className="label">Advance Payment</label><input type="number" className="input" value={modal.advancePayment} onChange={(e) => setModal({ ...modal, advancePayment: +e.target.value })} /></div>
            <div><label className="label">Expected Delivery</label><input type="date" className="input" value={modal.expectedDeliveryDate} onChange={(e) => setModal({ ...modal, expectedDeliveryDate: e.target.value })} /></div>
          </div>
          <button className="btn-primary w-full justify-center mt-4" onClick={save}>{modal.id ? "Save Changes" : "Create Repair Job"}</button>
        </Modal>
      )}

      {view && (
        <Modal title={`${view.repairId} - ${view.brand} ${view.model}`} onClose={() => setView(null)} wide>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-4">
            <div><b>Customer:</b> {view.customerName} ({view.phone})</div>
            <div><b>IMEI:</b> {view.imei}</div>
            <div><b>Problem:</b> {view.reportedProblem}</div>
            <div><b>Technician:</b> {view.assignedTechnician}</div>
            <div><b>Received:</b> {fmtDate(view.receivedDate)}</div>
            <div><b>Expected Delivery:</b> {fmtDate(view.expectedDeliveryDate)}</div>
          </div>

          <label className="label">Update Status</label>
          <div className="flex gap-1 flex-wrap mb-4">
            {STATUSES.map((s) => (
              <button key={s} onClick={() => updateStatus(view, s)}
                className={`btn-secondary text-xs ${view.status === s ? "ring-2 ring-brand-500" : ""}`}>{s}</button>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-3 mb-4">
            <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"><Wrench size={14} />Spare Parts Used</h4>
            {view.partsUsed.length === 0 ? <p className="text-xs text-slate-400 mb-2">No parts consumed yet.</p> : (
              <table className="data-table mb-2">
                <thead><tr><th>Part</th><th>Qty</th><th>Cost</th></tr></thead>
                <tbody>{view.partsUsed.map((p, i) => <tr key={i}><td>{p.name}</td><td>{p.qty}</td><td>{money(p.cost)}</td></tr>)}</tbody>
              </table>
            )}
            <div className="flex gap-2">
              <select className="input" value={partForm.productId} onChange={(e) => setPartForm({ ...partForm, productId: e.target.value })}>
                <option value="">Select product</option>
                {products.filter((p) => !p.isPhone).map((p) => <option key={p.id} value={p.id}>{p.name} ({p.currentStock} in stock)</option>)}
              </select>
              <input type="number" className="input w-20" value={partForm.qty} onChange={(e) => setPartForm({ ...partForm, qty: +e.target.value })} />
              <button className="btn-secondary" onClick={addPart} disabled={!partForm.productId}>Add</button>
            </div>
          </div>

          <div className="text-sm space-y-1">
            <div className="flex justify-between"><span>Service Charge</span><span>{money(view.serviceCharge)}</span></div>
            <div className="flex justify-between"><span>Parts Cost</span><span>{money(view.partsUsed.reduce((s, p) => s + p.cost, 0))}</span></div>
            <div className="flex justify-between font-semibold"><span>Final Cost</span><span>{money(view.finalCost)}</span></div>
            <div className="flex justify-between"><span>Advance Paid</span><span>{money(view.advancePayment)}</span></div>
            <div className="flex justify-between"><span>Remaining</span><span>{money(view.remainingPayment)}</span></div>
          </div>
        </Modal>
      )}
    </div>
  );
}
