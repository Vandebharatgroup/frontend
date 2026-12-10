import { useEffect, useMemo, useState } from "react";
import { money } from "../api.js";
import { ProductsService } from "../services/products.service.js";
import { CustomersService } from "../services/customers.service.js";
import { SettingsService } from "../services/settings.service.js";
import { SalesService } from "../services/sales.service.js";
import { PageHeader, Modal, Empty } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { Search, Trash2, Plus, Minus, UserPlus, Printer } from "lucide-react";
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
  const updateQty = (i, delta) => setCart((c) => c.map((x, idx) => idx === i ? { ...x, qty: Math.max(1, Math.min(x.qty + delta, x.stock)) } : x));
  const removeFromCart = (i) => setCart((c) => c.filter((_, idx) => idx !== i));

  const subtotal = cart.reduce((s, x) => s + x.qty * x.rate, 0);
  const netSubtotal = subtotal - Number(discount || 0);
  const gst = cart.reduce((s, x) => s + Math.round(x.qty * x.rate * x.gstRate / 100), 0);
  const total = netSubtotal + gst;

  const resetSale = () => { setCart([]); setDiscount(0); setAmountPaid(""); setCustomerId(""); };

  const checkout = async () => {
    setErr("");
    if (!customerId) return setErr("Select a customer.");
    if (cart.length === 0) return setErr("Cart is empty.");
    try {
      const sale = await SalesService.create({
        customerId, items: cart.map((c) => ({ productId: c.productId, qty: c.qty, rate: c.rate, imei: c.imei })),
        discount: Number(discount || 0), amountPaid: amountPaid === "" ? total : Number(amountPaid), paymentMethod
      });
      setLastInvoice(sale);
      toast.success(`Sale ${sale.invoiceNo} completed`);
      resetSale();
      load();
    } catch (e) { setErr(e.message); toast.error(e.message); }
  };

  const saveNewCustomer = async () => {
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
    row("GST", Number(sale.gst).toFixed(2));
    dashedLine();
    row("TOTAL", `Rs. ${Number(sale.total).toFixed(2)}`, 10, true);
    y += 1;
    row("Paid", Number(sale.amountPaid).toFixed(2));
    row("Balance Due", Number(sale.remaining).toFixed(2));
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
          <div className="relative mb-3">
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

          {cart.length === 0 ? <Empty text="Cart is empty. Search products to add." /> : (
            <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Item</th><th>Rate</th><th>Qty</th><th>Amount</th><th></th></tr></thead>
              <tbody>
                {cart.map((c, i) => (
                  <tr key={i}>
                    <td>{c.name}{c.imei && <div className="text-xs text-slate-400">IMEI: {c.imei}</div>}</td>
                    <td>{money(c.rate)}</td>
                    <td>
                      <div className="flex items-center gap-1">
                        <button onClick={() => updateQty(i, -1)} className="btn-secondary px-1.5 py-0.5"><Minus size={12} /></button>
                        {c.qty}
                        <button onClick={() => updateQty(i, 1)} className="btn-secondary px-1.5 py-0.5"><Plus size={12} /></button>
                      </div>
                    </td>
                    <td>{money(c.qty * c.rate)}</td>
                    <td><button onClick={() => removeFromCart(i)} className="text-red-500"><Trash2 size={15} /></button></td>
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
            <select className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Select customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>)}
            </select>
            <button className="btn-secondary" onClick={() => setNewCustomer({ name: "", phone: "", email: "", group: "Retail" })}><UserPlus size={16} /></button>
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
            <div className="flex justify-between"><span>GST</span><span>{money(gst)}</span></div>
            <div className="flex justify-between font-semibold text-base"><span>Total</span><span>{money(total)}</span></div>
          </div>
          <button className="btn-primary w-full justify-center mt-4" onClick={checkout}>Complete Sale</button>
        </div>
      </div>

      {newCustomer && (
        <Modal title="New Customer" onClose={() => setNewCustomer(null)}>
          <label className="label">Name</label>
          <input className="input mb-3" value={newCustomer.name} onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })} />
          <label className="label">Phone</label>
          <input className="input mb-3" value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} />
          <label className="label">Email</label>
          <input className="input mb-4" value={newCustomer.email} onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })} />
          <button className="btn-primary w-full justify-center" onClick={saveNewCustomer}>Save Customer</button>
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
