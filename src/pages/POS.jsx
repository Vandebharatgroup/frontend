import { useEffect, useMemo, useState } from "react";
import { money } from "../api.js";
import { ProductsService } from "../services/products.service.js";
import { CustomersService } from "../services/customers.service.js";
import { SettingsService } from "../services/settings.service.js";
import { SalesService } from "../services/sales.service.js";
import { PageHeader, Modal, Empty, StateSelect, SearchableSelect } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { Search, Trash2, Plus, Minus, UserPlus, Printer, PackagePlus, Pencil } from "lucide-react";
import { jsPDF } from "jspdf";
import { openPdfForPrint } from "../pdfPrint.js";

export default function POS() {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [settings, setSettings] = useState({});
  const [q, setQ] = useState("");
  const [cart, setCart] = useState([]); // {productId,name,qty,rate,gstRate,stock,imei}
  const [customerId, setCustomerId] = useState("");
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [amountPaid, setAmountPaid] = useState("");
  const [err, setErr] = useState("");
  const [newCustomer, setNewCustomer] = useState(null);
  const [customItem, setCustomItem] = useState(null);
  const [lastInvoice, setLastInvoice] = useState(null);
  const toast = useToast();

  const load = () => { ProductsService.getAll().then(setProducts); CustomersService.getAll().then(setCustomers); SettingsService.get().then(setSettings); };
  useEffect(() => { load(); }, []);

  const results = useMemo(() => {
    if (!q) return [];
    const ql = q.toLowerCase();
    return products.filter((p) => p.currentStock > 0 && [p.name, p.sku, p.barcode, p.modelNumber, ...(p.imeis || [])].join(" ").toLowerCase().includes(ql)).slice(0, 8);
  }, [q, products]);

  const addToCart = (p) => {
    setCart((c) => {
      const existing = c.find((x) => x.productId === p.id && !p.isPhone);
      if (existing) return c.map((x) => x === existing ? { ...x, qty: Math.min(x.qty + 1, p.currentStock) } : x);
      return [...c, { productId: p.id, name: p.name, qty: 1, rate: p.sellingPrice, gstRate: p.gstRate, stock: p.currentStock, isPhone: p.isPhone, imei: p.isPhone ? (p.imeis || [])[0] : null }];
    });
    setQ("");
  };
  const updateQty = (i, delta) => setCart((c) => c.map((x, idx) => idx === i ? { ...x, qty: Math.max(1, x.isCustom ? x.qty + delta : Math.min(x.qty + delta, x.stock)) } : x));
  const removeFromCart = (i) => setCart((c) => c.filter((_, idx) => idx !== i));

  const editCustomItem = (i) => {
    const c = cart[i];
    setCustomItem({ editIndex: i, name: c.name, qty: c.qty, rate: c.rate, gstRate: c.gstRate, costPrice: c.costPrice });
  };

  const addCustomItem = () => {
    if (!customItem.name.trim()) return toast.error("Item Name is required");
    if (!customItem.qty || Number(customItem.qty) <= 0) return toast.error("Qty is required");
    if (customItem.rate === "" || Number(customItem.rate) <= 0) return toast.error("Rate is required");
    if (customItem.gstRate === "" || Number(customItem.gstRate) < 0) return toast.error("GST % is required");
    const item = {
      productId: null, name: customItem.name, qty: Number(customItem.qty),
      rate: Number(customItem.rate), gstRate: Number(customItem.gstRate),
      costPrice: Number(customItem.costPrice || 0),
      stock: Infinity, isCustom: true, imei: null,
    };
    if (customItem.editIndex !== undefined) {
      setCart((c) => c.map((x, idx) => idx === customItem.editIndex ? item : x));
    } else {
      setCart((c) => [...c, item]);
    }
    setCustomItem(null);
  };

  const subtotal = cart.reduce((s, x) => s + x.qty * x.rate, 0);
  const netSubtotal = subtotal - Number(discount || 0);
  const gst = cart.reduce((s, x) => s + Math.round(x.qty * x.rate * x.gstRate / 100), 0);
  const total = netSubtotal + gst;
  // Blended rate across the bill (items can carry different GST%).
  const effectiveGstRate = netSubtotal > 0 ? (gst / netSubtotal) * 100 : 0;
  // Real CGST/SGST vs IGST split: IGST (undivided) when the selected
  // customer's billing state differs from the business's home state,
  // otherwise CGST+SGST split evenly - per Indian GST rules. A customer with
  // no state on file is treated as intra-state (can't prove otherwise).
  const selectedCustomer = customers.find((c) => c.id === customerId);
  const isInterstate = !!(selectedCustomer?.state && settings.state && selectedCustomer.state.trim().toLowerCase() !== settings.state.trim().toLowerCase());

  const resetSale = () => { setCart([]); setDiscount(0); setAmountPaid(""); setCustomerId(""); };

  const checkout = async () => {
    setErr("");
    if (!customerId) return setErr("Select a customer.");
    if (cart.length === 0) return setErr("Cart is empty.");
    try {
      const sale = await SalesService.create({
        customerId,
        items: cart.map((c) => ({
          productId: c.productId, qty: c.qty, rate: c.rate, gstRate: c.gstRate, imei: c.imei,
          ...(c.isCustom ? { name: c.name, costPrice: c.costPrice } : {}),
        })),
        discount: Number(discount || 0), amountPaid: amountPaid === "" ? total : Number(amountPaid), paymentMethod
      });
      setLastInvoice(sale);
      toast.success(`Sale ${sale.invoiceNo} completed`);
      resetSale();
      load();
    } catch (e) { setErr(e.message); toast.error(e.message); }
  };

  const findByPhone = (phone) => {
    const p = (phone || "").trim();
    if (!p) return null;
    return customers.find((c) => (c.phone || "").trim() === p) || null;
  };

  const saveNewCustomer = async () => {
    if (!newCustomer.name.trim()) return toast.error("Name is required");
    if (!newCustomer.state) return toast.error("State is required");
    const dup = findByPhone(newCustomer.phone);
    if (dup) return toast.error(`Customer already exists: ${dup.name} (${dup.phone})`);
    try {
      const c = await CustomersService.create(newCustomer);
      setCustomers((prev) => [...prev, c]);
      setCustomerId(c.id);
      setNewCustomer(null);
      toast.success("Customer added");
    } catch (e) { toast.error(e.message); }
  };

  // 80mm thermal roll width. jsPDF bakes a page's dimensions into the saved
  // file when it's created - mutating pageSize.height afterwards doesn't
  // actually resize it, so the real height has to be known up front. We draw
  // the receipt twice: once on a throwaway tall page purely to find out how
  // much vertical space it needs, then again on a page sized exactly to fit.
  const renderReceipt = (doc, sale) => {
    const W = 80;
    const margin = 4;
    const right = W - margin;
    const center = W / 2;
    let y = 6;

    const dashedLine = () => {
      doc.setLineDashPattern([0.8, 0.8], 0);
      doc.line(margin, y, right, y);
      doc.setLineDashPattern([], 0);
      y += 4;
    };
    const row = (left, rightText, size = 8, bold = false) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);
      doc.text(left, margin, y);
      if (rightText) doc.text(rightText, right, y, { align: "right" });
      y += size === 8 ? 4.5 : 5.5;
    };

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(settings.businessName || "Shop", center, y, { align: "center" });
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    if (settings.address) {
      const addrLines = doc.splitTextToSize(settings.address, W - margin * 2);
      addrLines.forEach((l) => { doc.text(l, center, y, { align: "center" }); y += 3.6; });
    }
    doc.text(`GSTIN: ${settings.gstin || "-"}`, center, y, { align: "center" }); y += 3.6;
    doc.text(`Ph: ${settings.phone || "-"}`, center, y, { align: "center" }); y += 4;

    dashedLine();
    row(`Inv: ${sale.invoiceNo}`, sale.date);
    row(`Customer: ${sale.customerName || "Walk-in"}`);
    dashedLine();

    row("Item", "Qty  Rate   Amt", 7.5, true);
    dashedLine();

    sale.items.forEach((it) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      const nameLines = doc.splitTextToSize(it.productName, W - margin * 2);
      nameLines.forEach((l) => { doc.text(l, margin, y); y += 4; });
      doc.setFontSize(7.5);
      doc.text(`${it.qty} x ${it.rate}`, margin, y);
      doc.text(String((it.qty * it.rate).toFixed(2)), right, y, { align: "right" });
      y += 4.5;
    });

    dashedLine();
    row("Subtotal", Number(sale.subtotal).toFixed(2));
    if (sale.discount) row("Discount", `-${Number(sale.discount).toFixed(2)}`);
    if (Number(sale.igst) > 0) {
      const igstRate = sale.subtotal > 0 ? (sale.igst / sale.subtotal) * 100 : 0;
      row(`IGST (${igstRate.toFixed(2)}%)`, Number(sale.igst).toFixed(2));
    } else {
      const cgstRate = sale.subtotal > 0 ? (sale.cgst / sale.subtotal) * 100 : 0;
      row(`CGST (${cgstRate.toFixed(2)}%)`, Number(sale.cgst).toFixed(2));
      row(`SGST (${cgstRate.toFixed(2)}%)`, Number(sale.sgst).toFixed(2));
    }
    dashedLine();
    row("TOTAL", `Rs. ${Number(sale.total).toFixed(2)}`, 10, true);
    y += 1;
    row("Paid", Number(sale.amountPaid).toFixed(2));
    row("Balance Due", Number(sale.remaining).toFixed(2));
    row("Payment Mode", sale.paymentMethod || "Cash");
    dashedLine();

    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.text("Thank you! Visit again.", center, y, { align: "center" });
    y += 6;

    return y;
  };

  const printPdf = (sale) => {
    const W = 80;
    const measured = renderReceipt(new jsPDF({ unit: "mm", format: [W, 1000] }), sale);
    const doc = new jsPDF({ unit: "mm", format: [W, measured] });
    renderReceipt(doc, sale);
    openPdfForPrint(doc, `${sale.invoiceNo}.pdf`);
  };

  return (
    <div>
      <PageHeader title="POS / Billing" />
      {err && <div className="bg-red-50 text-red-600 text-sm p-2 rounded mb-3">{err}</div>}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card">
          <div className="flex gap-2 mb-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
              <input className="input pl-8" placeholder="Search by name, SKU, barcode, model, IMEI..." value={q} onChange={(e) => setQ(e.target.value)} />
              {results.length > 0 && (
                <div className="absolute z-10 bg-white border border-slate-200 rounded-lg shadow-lg w-full mt-1 max-h-72 overflow-y-auto">
                  {results.map((p) => (
                    <div key={p.id} className="flex justify-between px-3 py-2 hover:bg-slate-50 cursor-pointer text-sm" onClick={() => addToCart(p)}>
                      <span>{p.name} <span className="text-slate-400">({p.currentStock} in stock)</span></span>
                      <span className="font-medium">{money(p.sellingPrice)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {/* <button className="btn-secondary whitespace-nowrap" onClick={() => setCustomItem({ name: "", qty: 1, rate: 0, gstRate: 18, costPrice: 0 })}>
              <PackagePlus size={16} />Add Custom Item
            </button> */}
          </div>

          {cart.length === 0 ? <Empty text="Cart is empty. Search products to add." /> : (
            <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Item</th><th>Rate</th><th>Qty</th><th>GST%</th><th>Amount</th><th></th></tr></thead>
              <tbody>
                {cart.map((c, i) => (
                  <tr key={i}>
                    <td>
                      {c.name}
                      {c.isCustom && <span className="text-xs text-amber-500 ml-1">(custom)</span>}
                      {c.imei && <div className="text-xs text-slate-400">IMEI: {c.imei}</div>}
                    </td>
                    <td>{money(c.rate)}</td>
                    <td>
                      <div className="flex items-center gap-1">
                        <button onClick={() => updateQty(i, -1)} className="btn-secondary px-1.5 py-0.5"><Minus size={12} /></button>
                        {c.qty}
                        <button onClick={() => updateQty(i, 1)} className="btn-secondary px-1.5 py-0.5"><Plus size={12} /></button>
                      </div>
                    </td>
                    <td>{c.gstRate}%</td>
                    <td>{money(c.qty * c.rate)}</td>
                    <td className="whitespace-nowrap">
                      {c.isCustom && <button onClick={() => editCustomItem(i)} className="text-slate-400 hover:text-brand-600 mr-2"><Pencil size={15} /></button>}
                      <button onClick={() => removeFromCart(i)} className="text-red-500"><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </div>

        <div className="card">
          <label className="label">Customer</label>
          <div className="flex gap-2 mb-3">
            <div className="flex-1">
              <SearchableSelect
                value={customerId}
                onChange={setCustomerId}
                options={customers}
                getLabel={(c) => `${c.name} (${c.phone})`}
                getSearchText={(c) => `${c.name} ${c.phone}`}
                placeholder="Select customer"
                searchPlaceholder="Search by name or phone..."
              />
            </div>
            <button className="btn-secondary" onClick={() => setNewCustomer({ name: "", phone: "", email: "", state: "", group: "Retail" })}><UserPlus size={16} /></button>
          </div>

          <label className="label">Discount (₹)</label>
          <input type="number" className="input mb-3" value={discount} onChange={(e) => setDiscount(e.target.value)} />

          <label className="label">Payment Method</label>
          <select className="input mb-3" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            {["Cash", "UPI", "Card", "Bank Transfer"].map((m) => <option key={m}>{m}</option>)}
          </select>

          <label className="label">Amount Received (blank = full)</label>
          <input type="number" className="input mb-4" placeholder={total.toString()} value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} />

          <div className="border-t border-slate-100 pt-3 text-sm space-y-1">
            <div className="flex justify-between"><span>Subtotal</span><span>{money(netSubtotal)}</span></div>
            {isInterstate ? (
              <div className="flex justify-between"><span>IGST ({effectiveGstRate.toFixed(2)}%)</span><span>{money(gst)}</span></div>
            ) : (
              <>
                <div className="flex justify-between"><span>CGST ({(effectiveGstRate / 2).toFixed(2)}%)</span><span>{money(gst / 2)}</span></div>
                <div className="flex justify-between"><span>SGST ({(effectiveGstRate / 2).toFixed(2)}%)</span><span>{money(gst / 2)}</span></div>
              </>
            )}
            <div className="flex justify-between font-semibold text-base"><span>Total</span><span>{money(total)}</span></div>
          </div>
          <button className="btn-primary w-full justify-center mt-4" onClick={checkout}>Complete Sale</button>
        </div>
      </div>

      {newCustomer && (
        <Modal title="New Customer" onClose={() => setNewCustomer(null)}>
          <label className="label">Name <span className="text-red-500">*</span></label>
          <input className="input mb-3" value={newCustomer.name} onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })} />
          <label className="label">Phone</label>
          <input className="input mb-1" value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} />
          <p className={`text-xs mb-3 ${findByPhone(newCustomer.phone) ? "text-red-500" : "invisible"}`}>
            Already added as "{findByPhone(newCustomer.phone)?.name}"
          </p>
          <label className="label">Email</label>
          <input className="input mb-3" value={newCustomer.email} onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })} />
          <label className="label">State (for GST) <span className="text-red-500">*</span></label>
          <div className="mb-1"><StateSelect value={newCustomer.state} onChange={(v) => setNewCustomer({ ...newCustomer, state: v })} /></div>
          <p className="text-xs text-slate-400 mb-4">Same state as your shop = CGST+SGST. Different state = IGST.</p>
          <button className="btn-primary w-full justify-center disabled:opacity-50 disabled:cursor-not-allowed" disabled={!!findByPhone(newCustomer.phone)} onClick={saveNewCustomer}>Save Customer</button>
        </Modal>
      )}

      {customItem && (
        <Modal title={customItem.editIndex !== undefined ? "Edit Custom Item" : "Add Custom Item"} onClose={() => setCustomItem(null)}>
          <p className="text-xs text-slate-400 mb-3">For items not in your inventory - won't affect stock.</p>
          <label className="label">Item Name <span className="text-red-500">*</span></label>
          <input className="input mb-3" value={customItem.name} onChange={(e) => setCustomItem({ ...customItem, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div><label className="label">Qty <span className="text-red-500">*</span></label><input type="number" className="input" value={customItem.qty} onChange={(e) => setCustomItem({ ...customItem, qty: e.target.value })} /></div>
            <div><label className="label">Rate (₹) <span className="text-red-500">*</span></label><input type="number" step="0.01" className="input" value={customItem.rate} onChange={(e) => setCustomItem({ ...customItem, rate: e.target.value })} /></div>
            <div><label className="label">GST % <span className="text-red-500">*</span></label><input type="number" step="0.01" className="input" value={customItem.gstRate} onChange={(e) => setCustomItem({ ...customItem, gstRate: e.target.value })} /></div>
            <div><label className="label">Cost Price (₹)</label><input type="number" step="0.01" className="input" placeholder="0" value={customItem.costPrice ?? ""} onChange={(e) => setCustomItem({ ...customItem, costPrice: e.target.value })} /></div>
          </div>
          <p className="text-xs text-slate-400 -mt-2 mb-4">Cost price is used for profit &amp; margin reports - leave blank if this item has no cost (e.g. a service charge).</p>
          <button className="btn-primary w-full justify-center" onClick={addCustomItem}>{customItem.editIndex !== undefined ? "Save Changes" : "Add to Bill"}</button>
        </Modal>
      )}

      {lastInvoice && (
        <Modal title="Sale Completed" onClose={() => setLastInvoice(null)}>
          <p className="text-sm mb-1">Invoice <b>{lastInvoice.invoiceNo}</b> created successfully.</p>
          <p className="text-sm mb-4">Total: {money(lastInvoice.total)} | Paid: {money(lastInvoice.amountPaid)} | Due: {money(lastInvoice.remaining)}</p>
          <button className="btn-primary w-full justify-center" onClick={() => printPdf(lastInvoice)}><Printer size={16} />Print / Download Invoice</button>
        </Modal>
      )}
    </div>
  );
}
