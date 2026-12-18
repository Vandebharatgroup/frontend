import { useEffect, useMemo, useState } from "react";
import { money, fmtDate } from "../api.js";
import { SalesService } from "../services/sales.service.js";
import { SettingsService } from "../services/settings.service.js";
import { PageHeader, Modal, Empty, Badge, Pagination, usePagination, DatePresetBar, datePreset, StatCard } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Search, RotateCcw, Printer, Trash2, Eye } from "lucide-react";
import { jsPDF } from "jspdf";
import { openPdfForPrint } from "../pdfPrint.js";

export default function Sales() {
  const [list, setList] = useState([]);
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [view, setView] = useState(null);
  const [settings, setSettings] = useState({});
  const toast = useToast();
  const confirm = useConfirm();

  const load = () => SalesService.getAll().then((d) => setList([...d].reverse()));
  useEffect(() => { load(); SettingsService.get().then(setSettings); }, []);

  // 80mm thermal-printer receipt layout (RETSOL RTP-82UE and similar), not
  // an A4 invoice - narrow page width with a dynamically computed height so
  // it prints on a continuous paper roll without blank trailing space.
  const downloadPdf = (sale) => {
    const PAGE_WIDTH = 80;
    const MARGIN = 4;
    const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
    const LINE = 4.5;
    const center = (doc, text, y) => doc.text(text, PAGE_WIDTH / 2, y, { align: "center" });
    const dashLine = (doc, y) => doc.text("-".repeat(40), MARGIN, y);

    // Pre-measure every line so the page height matches the content exactly.
    const estimate = new jsPDF({ unit: "mm", format: [PAGE_WIDTH, 1000] });
    estimate.setFontSize(8);
    let lineCount = 10; // header block + invoice/customer/date + separators
    const wrappedNames = sale.items.map((it) => estimate.splitTextToSize(it.productName, CONTENT_WIDTH));
    wrappedNames.forEach((lines) => { lineCount += lines.length + 1; });
    lineCount += 8; // totals + paid/due + payment mode + footer (GST split into CGST+SGST adds a line)

    const doc = new jsPDF({ unit: "mm", format: [PAGE_WIDTH, lineCount * LINE + MARGIN * 2] });

    let y = MARGIN + 3;
    doc.setFontSize(11); center(doc, settings.businessName || "Shop", y); y += LINE + 1;
    doc.setFontSize(8);
    if (settings.address) { center(doc, settings.address, y); y += LINE; }
    center(doc, `GSTIN: ${settings.gstin || "-"}  Ph: ${settings.phone || "-"}`, y); y += LINE + 1;
    dashLine(doc, y); y += LINE;

    doc.text(`Invoice: ${sale.invoiceNo}`, MARGIN, y); y += LINE;
    doc.text(`Date: ${sale.date}`, MARGIN, y); y += LINE;
    doc.text(`Customer: ${sale.customerName}`, MARGIN, y); y += LINE + 1;
    dashLine(doc, y); y += LINE;

    sale.items.forEach((it, i) => {
      wrappedNames[i].forEach((line) => { doc.text(line, MARGIN, y); y += LINE; });
      doc.text(`${it.qty} x ${it.rate} = ${it.qty * it.rate}`, MARGIN, y); y += LINE;
    });

    dashLine(doc, y); y += LINE;
    doc.text(`Subtotal:`, MARGIN, y); doc.text(String(sale.subtotal), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
    if (Number(sale.igst) > 0) {
      const igstRate = sale.subtotal > 0 ? (sale.igst / sale.subtotal) * 100 : 0;
      doc.text(`IGST (${igstRate.toFixed(2)}%):`, MARGIN, y); doc.text(Number(sale.igst).toFixed(2), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
    } else {
      const cgstRate = sale.subtotal > 0 ? (sale.cgst / sale.subtotal) * 100 : 0;
      doc.text(`CGST (${cgstRate.toFixed(2)}%):`, MARGIN, y); doc.text(Number(sale.cgst).toFixed(2), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
      doc.text(`SGST (${cgstRate.toFixed(2)}%):`, MARGIN, y); doc.text(Number(sale.sgst).toFixed(2), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
    }
    doc.setFontSize(10);
    doc.text(`Total:`, MARGIN, y); doc.text(`Rs. ${sale.total}`, PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE + 1;
    doc.setFontSize(8);
    doc.text(`Paid:`, MARGIN, y); doc.text(String(sale.amountPaid), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
    doc.text(`Balance Due:`, MARGIN, y); doc.text(String(sale.remaining), PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE;
    doc.text(`Payment Mode:`, MARGIN, y); doc.text(sale.paymentMethod || "Cash", PAGE_WIDTH - MARGIN, y, { align: "right" }); y += LINE + 1;

    dashLine(doc, y); y += LINE;
    center(doc, "Thank you for your business!", y);

    openPdfForPrint(doc, `${sale.invoiceNo}.pdf`);
  };

  const pickPreset = (key) => { const { from: f, to: t } = datePreset(key); setFrom(f); setTo(t); };
  const filtered = useMemo(() => list.filter((s) =>
    (!from || s.date >= from) && (!to || s.date <= to) &&
    (!q || [s.invoiceNo, s.customerName].join(" ").toLowerCase().includes(q.toLowerCase()))
  ), [list, q, from, to]);
  const { page, setPage, totalPages, pageItems, total, start } = usePagination(filtered);
  const totalRevenue = useMemo(() => filtered.reduce((s, x) => s + (x.status !== "return" ? Number(x.total) : 0), 0), [filtered]);
  const totalDue = useMemo(() => filtered.reduce((s, x) => s + Math.max(Number(x.remaining), 0), 0), [filtered]);

  const doReturn = async (id) => {
    if (!(await confirm("Process a full return for this sale? Stock will be restored.", "Confirm Sales Return"))) return;
    await SalesService.returnSale(id);
    toast.success("Return processed and stock restored");
    load();
  };

  const remove = async (s) => {
    if (s.amountPaid > 0) {
      toast.error("Cannot delete a sale that already has a payment recorded. Use Return instead.");
      return;
    }
    if (!(await confirm("Delete this sale? This cannot be undone.", "Confirm Delete"))) return;
    await SalesService.remove(s.id);
    toast.success("Sale deleted");
    load();
  };

  return (
    <div>
      <PageHeader title="Sales History" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Sales Revenue" value={money(totalRevenue)} color="blue" />
        <StatCard label="Entries" value={filtered.length} />
        <StatCard label="Total Due" value={money(totalDue)} color={totalDue > 0 ? "red" : "slate"} />
      </div>
      <div className="card mb-4 flex flex-wrap items-end gap-3">
        <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <DatePresetBar onPick={pickPreset} />
      </div>
      <div className="relative max-w-sm mb-4">
        <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
        <input className="input pl-8" placeholder="Search invoice or customer..." value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="card overflow-x-auto">
        {filtered.length === 0 ? <Empty text="No sales found." /> : (
          <>
            <table className="data-table">
              <thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Total Product</th><th>Total</th><th>Paid</th><th>Due</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {pageItems.map((s) => (
                  <tr key={s.id}>
                    <td className="font-medium cursor-pointer text-brand-600" onClick={() => setView(s)}>{s.invoiceNo}</td>
                    <td>{s.customerName}</td>
                    <td>{fmtDate(s.date)}</td>
                    <td>{s.items.length}</td>
                    <td>{money(s.total)}</td>
                    <td>{money(s.amountPaid)}</td>
                    <td>{s.remaining > 0 ? <Badge text={money(s.remaining)} color="red" /> : <Badge text="Paid" color="green" />}</td>
                    <td><Badge text={s.status} color={s.status === "return" ? "amber" : "blue"} /></td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-2 flex-nowrap">
                        <button onClick={() => setView(s)} className="text-slate-400 hover:text-brand-600" title="View Details"><Eye size={15} /></button>
                        <button onClick={() => downloadPdf(s)} className="text-slate-400 hover:text-brand-600" title="Print / Download Invoice"><Printer size={15} /></button>
                        {s.status === "completed" && <button onClick={() => doReturn(s.id)} className="text-slate-400 hover:text-red-600" title="Return"><RotateCcw size={15} /></button>}
                        {s.amountPaid > 0 ? (
                          <span className="text-slate-300 cursor-not-allowed" title="Cannot delete - payment already recorded, use Return instead"><Trash2 size={15} /></span>
                        ) : (
                          <button onClick={() => remove(s)} className="text-slate-400 hover:text-red-600" title="Delete"><Trash2 size={15} /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} total={total} pageSize={10} start={start} />
          </>
        )}
      </div>

      {view && (
        <Modal title={`Invoice ${view.invoiceNo}`} onClose={() => setView(null)}>
          <p className="text-sm mb-1"><b>Customer:</b> {view.customerName}</p>
          <p className="text-sm mb-3"><b>Date:</b> {fmtDate(view.date)}</p>
          <table className="data-table mb-3">
            <thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
            <tbody>
              {view.items.map((it, i) => (
                <tr key={i}><td>{it.productName}{it.imei && <div className="text-xs text-slate-400">IMEI: {it.imei}</div>}</td><td>{it.qty}</td><td>{money(it.rate)}</td><td>{money(it.qty * it.rate)}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="text-sm space-y-1">
            <div className="flex justify-between"><span>Subtotal</span><span>{money(view.subtotal)}</span></div>
            {Number(view.igst) > 0 ? (
              <div className="flex justify-between"><span>IGST ({(view.subtotal > 0 ? (view.igst / view.subtotal) * 100 : 0).toFixed(2)}%)</span><span>{money(view.igst)}</span></div>
            ) : (
              <>
                <div className="flex justify-between"><span>CGST ({(view.subtotal > 0 ? (view.cgst / view.subtotal) * 100 : 0).toFixed(2)}%)</span><span>{money(view.cgst)}</span></div>
                <div className="flex justify-between"><span>SGST ({(view.subtotal > 0 ? (view.sgst / view.subtotal) * 100 : 0).toFixed(2)}%)</span><span>{money(view.sgst)}</span></div>
              </>
            )}
            <div className="flex justify-between font-semibold"><span>Total</span><span>{money(view.total)}</span></div>
            <div className="flex justify-between"><span>Paid</span><span>{money(view.amountPaid)}</span></div>
            <div className="flex justify-between"><span>Due</span><span>{money(view.remaining)}</span></div>
          </div>
          <button className="btn-primary w-full justify-center mt-4" onClick={() => downloadPdf(view)}><Printer size={16} />Print / Download Invoice</button>
        </Modal>
      )}
    </div>
  );
}
