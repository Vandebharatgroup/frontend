import { useEffect, useMemo, useState } from "react";
import { money, fmtDate } from "../api.js";
import { PurchasesService } from "../services/purchases.service.js";
import { ProductsService } from "../services/products.service.js";
import { SuppliersService } from "../services/suppliers.service.js";
import { PageHeader, Modal, Empty, Badge, Pagination, usePagination, SearchInput, DatePresetBar, datePreset, StatCard } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Plus, Trash2, UserPlus, Pencil } from "lucide-react";

export default function Purchases() {
  const [list, setList] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [modal, setModal] = useState(null);
  const [newSupplier, setNewSupplier] = useState(null);
  const [err, setErr] = useState("");
  const toast = useToast();
  const confirm = useConfirm();

  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const load = () => PurchasesService.getAll().then((d) => setList([...d].reverse()));
  useEffect(() => { load(); ProductsService.getAll().then(setProducts); SuppliersService.getAll().then(setSuppliers); }, []);
  const pickPreset = (key) => { const { from: f, to: t } = datePreset(key); setFrom(f); setTo(t); };
  const filtered = useMemo(() => list.filter((p) =>
    (!from || p.date >= from) && (!to || p.date <= to) &&
    (!q || [p.invoiceNo, p.supplierName].join(" ").toLowerCase().includes(q.toLowerCase()))
  ), [list, q, from, to]);
  const { page, setPage, totalPages, pageItems, total, start } = usePagination(filtered);
  const totalAmount = useMemo(() => filtered.reduce((s, x) => s + Number(x.total), 0), [filtered]);
  const totalDue = useMemo(() => filtered.reduce((s, x) => s + Math.max(Number(x.remaining), 0), 0), [filtered]);

  const openNew = () => setModal({ supplierId: "", items: [], amountPaid: 0, paymentMethod: "Cash", notes: "" });
  const openEdit = (p) => setModal({
    id: p.id, supplierId: p.supplierId, paymentMethod: p.paymentMethod, notes: p.notes || "",
    amountPaid: p.amountPaid, shipping: p.shipping || 0, discount: p.discount || 0,
    items: p.items.map((it) => ({ productId: it.productId, qty: it.qty, rate: it.rate })),
  });
  const addItem = () => setModal({ ...modal, items: [...modal.items, { productId: "", qty: 1, rate: 0 }] });
  const updateItem = (i, field, val) => {
    const items = [...modal.items];
    items[i] = { ...items[i], [field]: val };
    if (field === "productId") { const p = products.find((x) => x.id === val); if (p) items[i].rate = p.purchasePrice; }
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
    return { subtotal, gst, total: subtotal + gst };
  };

  const save = async () => {
    setErr("");
    try {
      if (!modal.supplierId || modal.items.length === 0) return setErr("Select supplier and add at least one item.");
      if (modal.id) {
        await PurchasesService.update(modal.id, modal);
        toast.success("Purchase updated and stock adjusted");
      } else {
        await PurchasesService.create(modal);
        toast.success("Purchase recorded and stock updated");
      }
      setModal(null); load(); ProductsService.getAll().then(setProducts);
    } catch (e) { setErr(e.message); toast.error(e.message); }
  };

  const t = totals();

  const saveNewSupplier = async () => {
    try {
      const s = await SuppliersService.create(newSupplier);
      setSuppliers((prev) => [...prev, s]);
      setModal({ ...modal, supplierId: s.id });
      setNewSupplier(null);
      toast.success("Supplier added");
    } catch (e) { toast.error(e.message); }
  };

  const remove = async (p) => {
    const extra = p.amountPaid > 0 ? ` This will also remove the ${money(p.amountPaid)} payment recorded against it.` : "";
    if (!(await confirm(`Delete this purchase? Its stock will be reversed.${extra} This cannot be undone.`, "Confirm Delete"))) return;
    try {
      await PurchasesService.remove(p.id);
      toast.success("Purchase deleted and stock reversed");
      load(); ProductsService.getAll().then(setProducts);
    } catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <PageHeader title="Purchases" action={<button className="btn-primary" onClick={openNew}><Plus size={16} />New Purchase</button>} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Purchases" value={money(totalAmount)} color="blue" />
        <StatCard label="Entries" value={filtered.length} />
        <StatCard label="Total Payable" value={money(totalDue)} color={totalDue > 0 ? "red" : "slate"} />
      </div>
      <div className="card mb-4 flex flex-wrap items-end gap-3">
        <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <DatePresetBar onPick={pickPreset} />
      </div>
      <SearchInput value={q} onChange={setQ} placeholder="Search invoice or supplier..." />
      <div className="card overflow-x-auto">
        {filtered.length === 0 ? <Empty text="No purchases found." /> : (
          <>
            <table className="data-table">
              <thead><tr><th>Invoice</th><th>Supplier</th><th>Date</th><th>Total</th><th>Paid</th><th>Due</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {pageItems.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium">{p.invoiceNo}</td>
                    <td>{p.supplierName}</td>
                    <td>{fmtDate(p.date)}</td>
                    <td>{money(p.total)}</td>
                    <td>{money(p.amountPaid)}</td>
                    <td>{p.remaining > 0 ? <Badge text={money(p.remaining)} color="red" /> : <Badge text="Paid" color="green" />}</td>
                    <td><Badge text={p.status} color="blue" /></td>
                    <td className="text-right whitespace-nowrap">
                      <button className="text-slate-400 hover:text-brand-600 mr-2" title="Edit purchase" onClick={() => openEdit(p)}><Pencil size={15} /></button>
                      <button className="text-slate-400 hover:text-red-600" title="Delete purchase" onClick={() => remove(p)}><Trash2 size={15} /></button>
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
        <Modal title={modal.id ? "Edit Purchase" : "New Purchase"} onClose={() => setModal(null)} wide>
          {err && <div className="bg-red-50 text-red-600 text-sm p-2 rounded mb-3">{err}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            <div><label className="label">Supplier</label>
              <div className="flex gap-2">
                <select className="input" disabled={!!modal.id} value={modal.supplierId} onChange={(e) => setModal({ ...modal, supplierId: e.target.value })}>
                  <option value="">Select supplier</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                {!modal.id && <button type="button" className="btn-secondary shrink-0" title="Add new supplier" onClick={() => setNewSupplier({ name: "", phone: "", email: "", gstin: "" })}><UserPlus size={16} /></button>}
              </div>
              {modal.id && <p className="text-xs text-slate-400 mt-1">Supplier can't be changed after the purchase is created.</p>}
            </div>
            <div><label className="label">Payment Method</label>
              <select className="input" value={modal.paymentMethod} onChange={(e) => setModal({ ...modal, paymentMethod: e.target.value })}>
                {["Cash", "UPI", "Bank Transfer", "Card"].map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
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

          <div className="flex justify-between text-sm mb-1"><span>Subtotal</span><span>{money(t.subtotal)}</span></div>
          <div className="flex justify-between text-sm mb-1"><span>GST</span><span>{money(t.gst)}</span></div>
          <div className="flex justify-between font-semibold mb-3"><span>Total</span><span>{money(t.total)}</span></div>
          <div><label className="label">{modal.id ? "Amount Paid" : "Amount Paid Now"}</label><input type="number" className="input" value={modal.amountPaid} onChange={(e) => setModal({ ...modal, amountPaid: +e.target.value })} /></div>

          <button className="btn-primary w-full justify-center mt-4" onClick={save}>{modal.id ? "Save Changes" : "Save Purchase"}</button>
        </Modal>
      )}

      {newSupplier && (
        <Modal title="Add Supplier" onClose={() => setNewSupplier(null)}>
          <label className="label">Name</label>
          <input className="input mb-3" value={newSupplier.name} onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })} />
          <label className="label">Phone</label>
          <input className="input mb-3" value={newSupplier.phone} onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })} />
          <label className="label">Email</label>
          <input className="input mb-3" value={newSupplier.email} onChange={(e) => setNewSupplier({ ...newSupplier, email: e.target.value })} />
          <label className="label">GSTIN</label>
          <input className="input mb-4" value={newSupplier.gstin} onChange={(e) => setNewSupplier({ ...newSupplier, gstin: e.target.value })} />
          <button className="btn-primary w-full justify-center" onClick={saveNewSupplier} disabled={!newSupplier.name.trim()}>Save Supplier</button>
        </Modal>
      )}
    </div>
  );
}
