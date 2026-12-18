import { useEffect, useMemo, useState } from "react";
import { money, fmtDate } from "../api.js";
import { RepairsService } from "../services/repairs.service.js";
import { CustomersService } from "../services/customers.service.js";
import { ProductsService } from "../services/products.service.js";
import { SettingsService } from "../services/settings.service.js";
import { PageHeader, Modal, Empty, Badge, Pagination, usePagination, SearchInput, DatePresetBar, datePreset, SearchableSelect, StatCard } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Plus, Wrench, Pencil, Trash2, Printer } from "lucide-react";
import { jsPDF } from "jspdf";
import { openPdfForPrint } from "../pdfPrint.js";

const STATUSES = ["Received", "Diagnosing", "Waiting for Parts", "Repairing", "Ready for Delivery", "Delivered", "Cancelled"];
const statusColor = (s) => s === "Delivered" ? "green" : s === "Cancelled" ? "red" : s === "Ready for Delivery" ? "blue" : "amber";

const empty = { customerId: "", brand: "", model: "", imei: "", color: "", deviceCondition: "", reportedProblem: "", accessoriesReceived: "", estimatedCost: 0, serviceCharge: 0, gstRate: 0, advancePayment: 0, paymentMethod: "Cash", assignedTechnician: "", expectedDeliveryDate: "" };

export default function Repairs() {
  const [list, setList] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [settings, setSettings] = useState({});
  const [modal, setModal] = useState(null);
  const [view, setView] = useState(null);
  const [partForm, setPartForm] = useState({ productId: "", qty: 1 });
  const toast = useToast();
  const confirm = useConfirm();

  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const load = () => RepairsService.getAll().then((d) => setList([...d].reverse()));
  useEffect(() => { load(); CustomersService.getAll().then(setCustomers); ProductsService.getAll().then(setProducts); SettingsService.get().then(setSettings); }, []);
  const pickPreset = (key) => { const { from: f, to: t } = datePreset(key); setFrom(f); setTo(t); };

  // 80mm thermal-printer receipt layout, same style as the Sales invoice -
  // a repair job bill showing device/job details, parts used, service
  // charge and the advance/remaining balance.
  const downloadPdf = (rep) => {
    const PAGE_WIDTH = 80;
    const MARGIN = 4;
    const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
    const LINE = 4.5;
    const center = (doc, text, y) => doc.text(text, PAGE_WIDTH / 2, y, { align: "center" });
    const dashLine = (doc, y) => doc.text("-".repeat(40), MARGIN, y);

    const estimate = new jsPDF({ unit: "mm", format: [PAGE_WIDTH, 1000] });
    estimate.setFontSize(8);
    let lineCount = 14; // header + job/customer/device/problem block + separators
    const wrappedProblem = estimate.splitTextToSize(rep.reportedProblem || "-", CONTENT_WIDTH);
    lineCount += wrappedProblem.length;
    const wrappedParts = rep.partsUsed.map((p) => estimate.splitTextToSize(p.name, CONTENT_WIDTH));
    wrappedParts.forEach((lines) => { lineCount += lines.length + 1; });
    lineCount += 7; // totals + paid/due + payment mode + footer
    if (Number(rep.gst) > 0) lineCount += 2; // subtotal + (igst) or (cgst+sgst, +1 more)
    if (Number(rep.gst) > 0 && !(Number(rep.igst) > 0)) lineCount += 1;

    const doc = new jsPDF({ unit: "mm", format: [PAGE_WIDTH, lineCount * LINE + MARGIN * 2] });

    let y = MARGIN + 3;
    doc.setFontSize(11); center(doc, settings.businessName || "Shop", y); y += LINE + 1;
    doc.setFontSize(8);
    if (settings.address) { center(doc, settings.address, y); y += LINE; }
    center(doc, `GSTIN: ${settings.gstin || "-"}  Ph: ${settings.phone || "-"}`, y); y += LINE + 1;
    dashLine(doc, y); y += LINE;

    doc.text(`Repair Job: ${rep.repairId}`, MARGIN, y); y += LINE;
    doc.text(`Date: ${fmtDate(rep.receivedDate)}`, MARGIN, y); y += LINE;
    doc.text(`Customer: ${rep.customerName}${rep.phone ? ` (${rep.phone})` : ""}`, MARGIN, y); y += LINE;
    doc.text(`Device: ${rep.brand} ${rep.model}`, MARGIN, y); y += LINE;
    if (rep.imei) { doc.text(`IMEI: ${rep.imei}`, MARGIN, y); y += LINE; }
    doc.text(`Status: ${rep.status}`, MARGIN, y); y += LINE + 1;
    dashLine(doc, y); y += LINE;

    doc.text("Problem:", MARGIN, y); y += LINE;
    wrappedProblem.forEach((line) => { doc.text(line, MARGIN, y); y += LINE; });
    y += 0.5;
    dashLine(doc, y); y += LINE;

    if (rep.partsUsed.length > 0) {
      doc.text("Parts Used:", MARGIN, y); y += LINE;
      rep.partsUsed.forEach((p, i) => {
        wrappedParts[i].forEach((line) => { doc.text(line, MARGIN, y); y += LINE; });
        doc.text(`${p.qty} x = ${money(p.cost)}`, MARGIN, y); y += LINE;
      });
      dashLine(doc, y); y += LINE;
    }

    doc.text(`Service Charge:`, MARGIN, y); doc.text(String(rep.serviceCharge), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
    const partsCost = rep.partsUsed.reduce((s, p) => s + Number(p.cost), 0);
    if (partsCost > 0) {
      doc.text(`Parts Cost:`, MARGIN, y); doc.text(String(partsCost), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
    }
    if (Number(rep.gst) > 0) {
      doc.text(`Subtotal:`, MARGIN, y); doc.text(String(rep.subtotal), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
      if (Number(rep.igst) > 0) {
        doc.text(`IGST (${rep.gstRate}%):`, MARGIN, y); doc.text(Number(rep.igst).toFixed(2), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
      } else {
        doc.text(`CGST (${rep.gstRate / 2}%):`, MARGIN, y); doc.text(Number(rep.cgst).toFixed(2), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
        doc.text(`SGST (${rep.gstRate / 2}%):`, MARGIN, y); doc.text(Number(rep.sgst).toFixed(2), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
      }
    }
    doc.setFontSize(10);
    doc.text(`Total:`, MARGIN, y); doc.text(`Rs. ${rep.finalCost}`, PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE + 1;
    doc.setFontSize(8);
    doc.text(`Advance Paid:`, MARGIN, y); doc.text(String(rep.advancePayment), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
    doc.text(`Balance Due:`, MARGIN, y); doc.text(String(rep.remainingPayment), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
    doc.text(`Payment Mode:`, MARGIN, y); doc.text(rep.paymentMethod || "Cash", PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE + 1;

    dashLine(doc, y); y += LINE;
    center(doc, "Thank you for your business!", y);

    openPdfForPrint(doc, `${rep.repairId}.pdf`);
  };
  const filtered = useMemo(() => list.filter((r) =>
    (!from || r.receivedDate >= from) && (!to || r.receivedDate <= to) &&
    (!q || [r.repairId, r.customerName, r.brand, r.model, r.reportedProblem].join(" ").toLowerCase().includes(q.toLowerCase()))
  ), [list, q, from, to]);
  const { page, setPage, totalPages, pageItems, total, start } = usePagination(filtered);
  const inProgressCount = useMemo(() => filtered.filter((r) => r.status !== "Delivered" && r.status !== "Cancelled").length, [filtered]);
  const repairRevenue = useMemo(() => filtered.reduce((s, r) => s + (r.status === "Delivered" ? Number(r.finalCost) : 0), 0), [filtered]);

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
    const warnings = [];
    if (r.advancePayment > 0) warnings.push(`the ${money(r.advancePayment)} advance payment recorded on it`);
    if (r.status === "Delivered") warnings.push("its revenue already counted in Profit & Loss");
    const extra = warnings.length ? ` This will also remove ${warnings.join(" and ")}.` : "";
    if (!(await confirm(`Delete this repair job? Any spare parts used will be restored to stock.${extra} This cannot be undone.`, "Confirm Delete"))) return;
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Repair Jobs" value={filtered.length} />
        <StatCard label="In Progress" value={inProgressCount} color="amber" />
        <StatCard label="Repair Revenue" value={money(repairRevenue)} color="green" />
      </div>
      <div className="card mb-4 flex flex-wrap items-end gap-3">
        <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <DatePresetBar onPick={pickPreset} />
      </div>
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
                      <button className="text-slate-400 hover:text-brand-600 mr-2" title="Print / Download Bill" onClick={() => downloadPdf(r)}><Printer size={15} /></button>
                      <button className="text-slate-400 hover:text-brand-600 mr-2" title="Edit" onClick={() => setModal({ ...empty, ...r })}><Pencil size={15} /></button>
                      <button className="text-slate-400 hover:text-red-600" title="Delete" onClick={() => remove(r)}><Trash2 size={15} /></button>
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
              <SearchableSelect
                value={modal.customerId}
                onChange={(v) => setModal({ ...modal, customerId: v })}
                options={customers}
                getLabel={(c) => `${c.name} (${c.phone})`}
                getSearchText={(c) => `${c.name} ${c.phone}`}
                placeholder="Select customer"
                searchPlaceholder="Search by name or phone..."
                disabled={!!modal.id}
              />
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
            <div>
              <label className="label">Payment Method</label>
              <select className="input" value={modal.paymentMethod} onChange={(e) => setModal({ ...modal, paymentMethod: e.target.value })}>
                {["Cash", "UPI", "Card", "Bank Transfer"].map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div className="col-span-2 flex items-center gap-2">
              <input type="checkbox" id="applyGst" checked={modal.gstRate > 0} onChange={(e) => setModal({ ...modal, gstRate: e.target.checked ? 18 : 0 })} />
              <label htmlFor="applyGst" className="text-sm">Apply GST on this bill</label>
            </div>
            {modal.gstRate > 0 && (
              <div><label className="label">GST Rate (%)</label><input type="number" className="input" value={modal.gstRate} onChange={(e) => setModal({ ...modal, gstRate: +e.target.value })} /></div>
            )}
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
            <div className="flex justify-between"><span>Parts Cost</span><span>{money(view.partsUsed.reduce((s, p) => s + Number(p.cost), 0))}</span></div>
            <div className="flex justify-between"><span>Subtotal</span><span>{money(view.subtotal)}</span></div>
            {Number(view.igst) > 0 ? (
              <div className="flex justify-between"><span>IGST ({view.gstRate}%)</span><span>{money(view.igst)}</span></div>
            ) : Number(view.gst) > 0 ? (
              <>
                <div className="flex justify-between"><span>CGST ({view.gstRate / 2}%)</span><span>{money(view.cgst)}</span></div>
                <div className="flex justify-between"><span>SGST ({view.gstRate / 2}%)</span><span>{money(view.sgst)}</span></div>
              </>
            ) : null}
            <div className="flex justify-between font-semibold"><span>Final Cost</span><span>{money(view.finalCost)}</span></div>
            <div className="flex justify-between"><span>Advance Paid</span><span>{money(view.advancePayment)}</span></div>
            <div className="flex justify-between"><span>Remaining</span><span>{money(view.remainingPayment)}</span></div>
            <div className="flex justify-between"><span>Payment Method</span><span>{view.paymentMethod || "Cash"}</span></div>
          </div>
          <button className="btn-primary w-full justify-center mt-4" onClick={() => downloadPdf(view)}><Printer size={16} />Print / Download Bill</button>
        </Modal>
      )}
    </div>
  );
}
