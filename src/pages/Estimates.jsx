import { useEffect, useMemo, useState } from "react";
import { money, fmtDate } from "../api.js";
import { EstimatesService } from "../services/estimates.service.js";
import { SalesOrdersService } from "../services/salesOrders.service.js";
import { DeliveryChallansService } from "../services/deliveryChallans.service.js";
import { SalesService } from "../services/sales.service.js";
import { CustomersService } from "../services/customers.service.js";
import { ProductsService } from "../services/products.service.js";
import { SettingsService } from "../services/settings.service.js";
import { PageHeader, Modal, Empty, Badge, Pagination, usePagination, SearchInput, DatePresetBar, datePreset, StatCard } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Plus, Trash2, ArrowRightCircle, Printer, Truck } from "lucide-react";
import { jsPDF } from "jspdf";

const TABS = ["Estimates / Quotations", "Sales Orders", "Delivery Challans"];
const EST_STATUS = ["pending", "accepted", "rejected", "expired", "converted"];
const statusColor = (s) => s === "converted" || s === "accepted" ? "green" : s === "rejected" || s === "expired" ? "red" : "amber";

export default function Estimates() {
  const [tab, setTab] = useState(TABS[0]);
  const [estimates, setEstimates] = useState([]);
  const [orders, setOrders] = useState([]);
  const [challans, setChallans] = useState([]);
  const [sales, setSales] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [settings, setSettings] = useState({});
  const [modal, setModal] = useState(null); // {kind:'estimate'|'order', customerId, items, discount, validTill, notes}
  const [challanModal, setChallanModal] = useState(null);
  const [err, setErr] = useState("");
  const toast = useToast();
  const confirm = useConfirm();

  const loadAll = () => {
    EstimatesService.getAll().then((d) => setEstimates([...d].reverse()));
    SalesOrdersService.getAll().then((d) => setOrders([...d].reverse()));
    DeliveryChallansService.getAll().then((d) => setChallans([...d].reverse()));
    SalesService.getAll().then(setSales);
    CustomersService.getAll().then(setCustomers);
    ProductsService.getAll().then(setProducts);
    SettingsService.get().then(setSettings);
  };
  useEffect(() => { loadAll(); }, []);
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const pickPreset = (key) => { const { from: f, to: t } = datePreset(key); setFrom(f); setTo(t); };
  const inRange = (d) => (!from || d >= from) && (!to || d <= to);
  const filteredEstimates = useMemo(() => estimates.filter((e) => inRange(e.date) && (!q || [e.estimateNo, e.customerName].join(" ").toLowerCase().includes(q.toLowerCase()))), [estimates, q, from, to]);
  const filteredOrders = useMemo(() => orders.filter((o) => inRange(o.date) && (!q || [o.orderNo, o.customerName].join(" ").toLowerCase().includes(q.toLowerCase()))), [orders, q, from, to]);
  const filteredChallans = useMemo(() => challans.filter((c) => inRange(c.date) && (!q || [c.challanNo, c.invoiceNo, c.customerName].join(" ").toLowerCase().includes(q.toLowerCase()))), [challans, q, from, to]);
  const estimatesStats = useMemo(() => ({
    total: filteredEstimates.length,
    pending: filteredEstimates.filter((e) => e.status === "pending").length,
    converted: filteredEstimates.filter((e) => e.status === "converted").length,
  }), [filteredEstimates]);
  const ordersStats = useMemo(() => ({
    total: filteredOrders.length,
    open: filteredOrders.filter((o) => o.status === "open").length,
    value: filteredOrders.reduce((s, o) => s + Number(o.total), 0),
  }), [filteredOrders]);
  const estimatesPg = usePagination(filteredEstimates);
  const ordersPg = usePagination(filteredOrders);
  const challansPg = usePagination(filteredChallans);

  const openNew = (kind) => setModal({ kind, customerId: "", items: [], discount: 0, validTill: "", notes: "" });
  const addItem = () => setModal({ ...modal, items: [...modal.items, { productId: "", qty: 1, rate: 0 }] });
  const updateItem = (i, field, val) => {
    const items = [...modal.items];
    items[i] = { ...items[i], [field]: val };
    if (field === "productId") { const p = products.find((x) => x.id === val); if (p) items[i].rate = p.sellingPrice; }
    setModal({ ...modal, items });
  };
  const removeItem = (i) => setModal({ ...modal, items: modal.items.filter((_, idx) => idx !== i) });

  const totals = () => {
    if (!modal) return { subtotal: 0, gst: 0, total: 0 };
    let subtotal = 0, gst = 0;
    modal.items.forEach((it) => {
      const p = products.find((x) => x.id === it.productId);
      subtotal += it.qty * it.rate;
      gst += Math.round(it.qty * it.rate * ((p?.gstRate || 0) / 100));
    });
    const net = subtotal - Number(modal.discount || 0);
    return { subtotal: net, gst, total: net + gst };
  };

  const save = async () => {
    setErr("");
    if (!modal.customerId || modal.items.length === 0) return setErr("Select customer and add at least one item.");
    try {
      if (modal.kind === "estimate") await EstimatesService.create(modal);
      else await SalesOrdersService.create(modal);
      toast.success(modal.kind === "estimate" ? "Estimate created" : "Sales order created");
      setModal(null); loadAll();
    } catch (e) { setErr(e.message); }
  };

  const convertEstimate = async (est) => {
    if (!(await confirm(`Convert ${est.estimateNo} into a sales invoice? Stock will be deducted.`, "Convert to Invoice"))) return;
    try { await EstimatesService.convert(est.id); toast.success("Converted to invoice"); loadAll(); }
    catch (e) { toast.error(e.message); }
  };
  const convertOrder = async (o) => {
    if (!(await confirm(`Convert ${o.orderNo} into a sales invoice? Stock will be deducted.`, "Convert to Invoice"))) return;
    try { await SalesOrdersService.convert(o.id); toast.success("Converted to invoice"); loadAll(); }
    catch (e) { toast.error(e.message); }
  };
  const setEstStatus = async (est, status) => { await EstimatesService.updateStatus(est.id, status); toast.success(`Marked ${status}`); loadAll(); };
  const deleteEstimate = async (id) => { if (await confirm("Delete this estimate?")) { await EstimatesService.remove(id); toast.success("Deleted"); loadAll(); } };
  const deleteOrder = async (id) => { if (await confirm("Delete this sales order?")) { await SalesOrdersService.remove(id); toast.success("Deleted"); loadAll(); } };
  const deleteChallan = async (id) => { if (await confirm("Delete this delivery challan?")) { await DeliveryChallansService.remove(id); toast.success("Deleted"); loadAll(); } };

  const createChallan = async () => {
    try {
      await DeliveryChallansService.create(challanModal);
      toast.success("Delivery challan created");
      setChallanModal(null); loadAll();
    } catch (e) { toast.error(e.message); }
  };

  const printDoc = (doc_, title, items, extra = {}) => {
    const d = new jsPDF();
    d.setFontSize(14); d.text(settings.businessName || "Shop", 14, 15);
    d.setFontSize(9); d.text(settings.address || "", 14, 21);
    d.setFontSize(12); d.text(title, 14, 32);
    let y = 45;
    d.setFontSize(9);
    Object.entries(extra).forEach(([k, v]) => { d.text(`${k}: ${v}`, 14, y); y += 6; });
    y += 4;
    items.forEach((it) => { d.text(`${it.productName || it.name}  x${it.qty}  @${it.rate || ""}`, 14, y); y += 6; });
    d.save(`${doc_}.pdf`);
  };

  const t = totals();

  return (
    <div>
      <PageHeader title="Estimates, Orders & Delivery" />
      <div className="flex flex-wrap gap-2 mb-4">
        {TABS.map((tb) => <button key={tb} className={`btn-secondary ${tab === tb ? "ring-2 ring-brand-500" : ""}`} onClick={() => setTab(tb)}>{tb}</button>)}
      </div>
      <div className="card mb-4 flex flex-wrap items-end gap-3">
        <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <DatePresetBar onPick={pickPreset} />
      </div>
      <SearchInput value={q} onChange={setQ} placeholder="Search by number or customer..." />

      {tab === "Estimates / Quotations" && (
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
            <StatCard label="Total Estimates" value={estimatesStats.total} />
            <StatCard label="Pending" value={estimatesStats.pending} color="amber" />
            <StatCard label="Converted" value={estimatesStats.converted} color="green" />
          </div>
          <div className="flex justify-end mb-3"><button className="btn-primary" onClick={() => openNew("estimate")}><Plus size={16} />New Estimate</button></div>
          <div className="card overflow-x-auto">
            {filteredEstimates.length === 0 ? <Empty text="No estimates found." /> : (
              <>
                <table className="data-table">
                  <thead><tr><th>No.</th><th>Customer</th><th>Date</th><th>Valid Till</th><th>Total</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {estimatesPg.pageItems.map((e) => (
                      <tr key={e.id}>
                        <td className="font-medium">{e.estimateNo}</td><td>{e.customerName}</td><td>{fmtDate(e.date)}</td>
                        <td>{e.validTill ? fmtDate(e.validTill) : "-"}</td><td>{money(e.total)}</td>
                        <td><Badge text={e.status} color={statusColor(e.status)} /></td>
                        <td className="whitespace-nowrap">
                          {e.status === "pending" && (
                            <>
                              <button className="text-emerald-600 mr-2" title="Convert to Invoice" onClick={() => convertEstimate(e)}><ArrowRightCircle size={16} /></button>
                              <button className="text-slate-400 hover:text-emerald-600 mr-1 text-xs" onClick={() => setEstStatus(e, "accepted")}>Accept</button>
                              <button className="text-slate-400 hover:text-red-600 mr-2 text-xs" onClick={() => setEstStatus(e, "rejected")}>Reject</button>
                            </>
                          )}
                          <button className="text-slate-400 hover:text-brand-600 mr-2" onClick={() => printDoc(e.estimateNo, "ESTIMATE", e.items, { Customer: e.customerName, Date: e.date })}><Printer size={15} /></button>
                          <button className="text-slate-400 hover:text-red-600" onClick={() => deleteEstimate(e.id)}><Trash2 size={15} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination page={estimatesPg.page} totalPages={estimatesPg.totalPages} onChange={estimatesPg.setPage} total={estimatesPg.total} pageSize={10} start={estimatesPg.start} />
              </>
            )}
          </div>
        </div>
      )}

      {tab === "Sales Orders" && (
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
            <StatCard label="Total Sales Orders" value={ordersStats.total} />
            <StatCard label="Open" value={ordersStats.open} color="amber" />
            <StatCard label="Total Value" value={money(ordersStats.value)} color="blue" />
          </div>
          <div className="flex justify-end mb-3"><button className="btn-primary" onClick={() => openNew("order")}><Plus size={16} />New Sales Order</button></div>
          <div className="card overflow-x-auto">
            {filteredOrders.length === 0 ? <Empty text="No sales orders found." /> : (
              <>
                <table className="data-table">
                  <thead><tr><th>No.</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {ordersPg.pageItems.map((o) => (
                      <tr key={o.id}>
                        <td className="font-medium">{o.orderNo}</td><td>{o.customerName}</td><td>{fmtDate(o.date)}</td><td>{money(o.total)}</td>
                        <td><Badge text={o.status} color={o.status === "converted" ? "green" : "blue"} /></td>
                        <td className="whitespace-nowrap">
                          {o.status === "open" && <button className="text-emerald-600 mr-2" title="Convert to Invoice" onClick={() => convertOrder(o)}><ArrowRightCircle size={16} /></button>}
                          <button className="text-slate-400 hover:text-brand-600 mr-2" onClick={() => printDoc(o.orderNo, "SALES ORDER", o.items, { Customer: o.customerName, Date: o.date })}><Printer size={15} /></button>
                          <button className="text-slate-400 hover:text-red-600" onClick={() => deleteOrder(o.id)}><Trash2 size={15} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination page={ordersPg.page} totalPages={ordersPg.totalPages} onChange={ordersPg.setPage} total={ordersPg.total} pageSize={10} start={ordersPg.start} />
              </>
            )}
          </div>
        </div>
      )}

      {tab === "Delivery Challans" && (
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
            <StatCard label="Total Challans" value={filteredChallans.length} />
          </div>
          <div className="flex justify-end mb-3"><button className="btn-primary" onClick={() => setChallanModal({ saleId: "", vehicleNo: "", notes: "" })}><Truck size={16} />New Delivery Challan</button></div>
          <div className="card overflow-x-auto">
            {filteredChallans.length === 0 ? <Empty text="No delivery challans found." /> : (
              <>
                <table className="data-table">
                  <thead><tr><th>Challan No.</th><th>Invoice</th><th>Customer</th><th>Date</th><th>Vehicle</th><th></th></tr></thead>
                  <tbody>
                    {challansPg.pageItems.map((c) => (
                      <tr key={c.id}>
                        <td className="font-medium">{c.challanNo}</td><td>{c.invoiceNo}</td><td>{c.customerName}</td><td>{fmtDate(c.date)}</td><td>{c.vehicleNo || "-"}</td>
                        <td className="whitespace-nowrap">
                          <button className="text-slate-400 hover:text-brand-600 mr-2" onClick={() => printDoc(c.challanNo, "DELIVERY CHALLAN", c.items, { Customer: c.customerName, Invoice: c.invoiceNo, Date: c.date })}><Printer size={15} /></button>
                          <button className="text-slate-400 hover:text-red-600" onClick={() => deleteChallan(c.id)}><Trash2 size={15} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination page={challansPg.page} totalPages={challansPg.totalPages} onChange={challansPg.setPage} total={challansPg.total} pageSize={10} start={challansPg.start} />
              </>
            )}
          </div>
        </div>
      )}

      {modal && (
        <Modal title={modal.kind === "estimate" ? "New Estimate / Quotation" : "New Sales Order"} onClose={() => setModal(null)} wide>
          {err && <div className="bg-red-50 text-red-600 text-sm p-2 rounded mb-3">{err}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            <div><label className="label">Customer</label>
              <select className="input" value={modal.customerId} onChange={(e) => setModal({ ...modal, customerId: e.target.value })}>
                <option value="">Select customer</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>)}
              </select>
            </div>
            {modal.kind === "estimate" && (
              <div><label className="label">Valid Till</label><input type="date" className="input" value={modal.validTill} onChange={(e) => setModal({ ...modal, validTill: e.target.value })} /></div>
            )}
          </div>

          <div className="border border-slate-200 rounded-lg mb-3">
            <table className="data-table">
              <thead><tr><th>Product</th><th>Qty</th><th>Rate</th><th>Line Total</th><th></th></tr></thead>
              <tbody>
                {modal.items.map((it, i) => (
                  <tr key={i}>
                    <td>
                      <select className="input" value={it.productId} onChange={(e) => updateItem(i, "productId", e.target.value)}>
                        <option value="">Select</option>
                        {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </td>
                    <td><input type="number" className="input w-20" value={it.qty} onChange={(e) => updateItem(i, "qty", +e.target.value)} /></td>
                    <td><input type="number" className="input w-24" value={it.rate} onChange={(e) => updateItem(i, "rate", +e.target.value)} /></td>
                    <td>{money(it.qty * it.rate)}</td>
                    <td><button onClick={() => removeItem(i)} className="text-red-500"><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button className="btn-secondary m-2" onClick={addItem}><Plus size={14} />Add Item</button>
          </div>

          <div><label className="label">Discount (₹)</label><input type="number" className="input mb-3" value={modal.discount} onChange={(e) => setModal({ ...modal, discount: +e.target.value })} /></div>
          <div className="flex justify-between text-sm mb-1"><span>Subtotal</span><span>{money(t.subtotal)}</span></div>
          <div className="flex justify-between text-sm mb-1"><span>GST</span><span>{money(t.gst)}</span></div>
          <div className="flex justify-between font-semibold mb-3"><span>Total</span><span>{money(t.total)}</span></div>

          <button className="btn-primary w-full justify-center" onClick={save}>Save</button>
        </Modal>
      )}

      {challanModal && (
        <Modal title="New Delivery Challan" onClose={() => setChallanModal(null)}>
          <label className="label">Linked Sales Invoice</label>
          <select className="input mb-3" value={challanModal.saleId} onChange={(e) => setChallanModal({ ...challanModal, saleId: e.target.value })}>
            <option value="">Select invoice</option>
            {sales.filter((s) => s.status === "completed").map((s) => <option key={s.id} value={s.id}>{s.invoiceNo} - {s.customerName}</option>)}
          </select>
          <label className="label">Vehicle Number</label>
          <input className="input mb-3" value={challanModal.vehicleNo} onChange={(e) => setChallanModal({ ...challanModal, vehicleNo: e.target.value })} />
          <label className="label">Notes</label>
          <input className="input mb-4" value={challanModal.notes} onChange={(e) => setChallanModal({ ...challanModal, notes: e.target.value })} />
          <button className="btn-primary w-full justify-center" onClick={createChallan}>Create Challan</button>
        </Modal>
      )}
    </div>
  );
}
