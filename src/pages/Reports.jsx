import { useEffect, useMemo, useState } from "react";
import { money, fmtDate } from "../api.js";
import { ReportsService } from "../services/reports.service.js";
import { PageHeader, StatCard, Empty, Pagination, usePagination, SearchInput, DatePresetBar, datePreset } from "../components/Common.jsx";
import { Download } from "lucide-react";

function toCsv(rows, filename) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
}

const TABS = ["Sales", "Purchases", "Stock", "Profit & Loss"];

export default function Reports() {
  const [tab, setTab] = useState("Sales");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [stock, setStock] = useState([]);
  const [pnl, setPnl] = useState(null);

  const load = (f = from, t = to) => {
    const qs = new URLSearchParams();
    if (f) qs.set("from", f);
    if (t) qs.set("to", t);
    ReportsService.getSales(qs).then(setSales);
    ReportsService.getPurchases(qs).then(setPurchases);
    ReportsService.getStock().then(setStock);
    ReportsService.getPnl(qs).then(setPnl);
  };
  useEffect(() => { load(); }, []);

  const applyPreset = (key) => {
    const { from: f, to: t } = datePreset(key);
    setFrom(f); setTo(t); load(f, t);
  };
  const [q, setQ] = useState("");
  const filteredSales = useMemo(() => sales.filter((s) => !q || [s.invoiceNo, s.customerName].join(" ").toLowerCase().includes(q.toLowerCase())), [sales, q]);
  const filteredPurchases = useMemo(() => purchases.filter((p) => !q || [p.invoiceNo, p.supplierName].join(" ").toLowerCase().includes(q.toLowerCase())), [purchases, q]);
  const filteredStock = useMemo(() => stock.filter((s) => !q || [s.name, s.category].join(" ").toLowerCase().includes(q.toLowerCase())), [stock, q]);
  const salesPg = usePagination(filteredSales);
  const purchasesPg = usePagination(filteredPurchases);
  const stockPg = usePagination(filteredStock);

  return (
    <div>
      <PageHeader title="Reports & Analytics" />
      <div className="card mb-5">
        <div className="flex flex-wrap gap-3 items-end mb-3">
          <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
          <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          <button className="btn-primary" onClick={() => load()}>Apply Filter</button>
        </div>
        <DatePresetBar onPick={applyPreset} />
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {TABS.map((t) => (
          <button key={t} className={`btn-secondary ${tab === t ? "ring-2 ring-brand-500" : ""}`} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      {tab !== "Profit & Loss" && (
        <SearchInput value={q} onChange={setQ} placeholder="Search by invoice, customer, supplier, or product..." />
      )}

      {tab === "Sales" && (
        <div className="card overflow-x-auto">
          <div className="flex justify-end mb-2"><button className="btn-secondary" onClick={() => toCsv(filteredSales, "sales_report.csv")}><Download size={14} />Export CSV</button></div>
          {filteredSales.length === 0 ? <Empty text="No sales found." /> : (
            <>
              <table className="data-table">
                <thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Total</th><th>GST</th></tr></thead>
                <tbody>{salesPg.pageItems.map((s) => <tr key={s.id}><td>{s.invoiceNo}</td><td>{s.customerName}</td><td>{fmtDate(s.date)}</td><td>{money(s.total)}</td><td>{money(s.gst)}</td></tr>)}</tbody>
              </table>
              <Pagination page={salesPg.page} totalPages={salesPg.totalPages} onChange={salesPg.setPage} total={salesPg.total} pageSize={10} start={salesPg.start} />
            </>
          )}
        </div>
      )}

      {tab === "Purchases" && (
        <div className="card overflow-x-auto">
          <div className="flex justify-end mb-2"><button className="btn-secondary" onClick={() => toCsv(filteredPurchases, "purchase_report.csv")}><Download size={14} />Export CSV</button></div>
          {filteredPurchases.length === 0 ? <Empty text="No purchases found." /> : (
            <>
              <table className="data-table">
                <thead><tr><th>Invoice</th><th>Supplier</th><th>Date</th><th>Total</th><th>GST</th></tr></thead>
                <tbody>{purchasesPg.pageItems.map((p) => <tr key={p.id}><td>{p.invoiceNo}</td><td>{p.supplierName}</td><td>{fmtDate(p.date)}</td><td>{money(p.total)}</td><td>{money(p.gst)}</td></tr>)}</tbody>
              </table>
              <Pagination page={purchasesPg.page} totalPages={purchasesPg.totalPages} onChange={purchasesPg.setPage} total={purchasesPg.total} pageSize={10} start={purchasesPg.start} />
            </>
          )}
        </div>
      )}

      {tab === "Stock" && (
        <div className="card overflow-x-auto">
          <div className="flex justify-end mb-2"><button className="btn-secondary" onClick={() => toCsv(filteredStock, "stock_report.csv")}><Download size={14} />Export CSV</button></div>
          {filteredStock.length === 0 ? <Empty text="No stock data found." /> : (
            <>
              <table className="data-table">
                <thead><tr><th>Product</th><th>Category</th><th>Stock</th><th>Stock Value</th></tr></thead>
                <tbody>{stockPg.pageItems.map((s) => <tr key={s.id}><td>{s.name}</td><td>{s.category}</td><td>{s.stock}</td><td>{money(s.stockValue)}</td></tr>)}</tbody>
              </table>
              <Pagination page={stockPg.page} totalPages={stockPg.totalPages} onChange={stockPg.setPage} total={stockPg.total} pageSize={10} start={stockPg.start} />
            </>
          )}
        </div>
      )}

      {tab === "Profit & Loss" && pnl && (
        <div className="card max-w-xl">
          <div className="space-y-2 text-sm">
            <Row label="Total Sales" val={pnl.totalSales} />
            <Row label="Cost of Goods Sold" val={-pnl.cogs} />
            <Row label="Gross Profit" val={pnl.grossProfit} bold />
            <Row label="Repair Revenue" val={pnl.repairRevenue} />
            <Row label="Repair Parts Cost" val={-pnl.repairPartsCost} />
            <Row label="Other Income" val={pnl.otherIncome} />
            <Row label="Operating Expenses" val={-pnl.totalExpenses} />
            <div className="border-t border-slate-200 pt-2">
              <Row label="Net Profit" val={pnl.netProfit} bold big />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, val, bold, big }) {
  return (
    <div className={`flex justify-between ${bold ? "font-semibold" : ""} ${big ? "text-lg" : ""}`}>
      <span>{label}</span>
      <span className={val < 0 ? "text-red-600" : ""}>{money(val)}</span>
    </div>
  );
}
