import { useEffect, useMemo, useState } from "react";
import { money } from "../api.js";
import { DashboardService } from "../services/dashboard.service.js";
import { PageHeader, StatCard, Empty, DatePresetBar, datePreset } from "../components/Common.jsx";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, Legend, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const COLORS = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"];
const MAX_PIE_SLICES = 6;

// Collapses long tails of tiny categories into "Other" so the pie chart stays readable.
function topSlices(items, max) {
  const sorted = [...items].sort((a, b) => b.value - a.value);
  if (sorted.length <= max) return sorted;
  const top = sorted.slice(0, max);
  const otherValue = sorted.slice(max).reduce((s, x) => s + x.value, 0);
  return [...top, { name: "Other", value: otherValue }];
}

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = (f = from, t = to) => DashboardService.get(f, t).then(setD);
  useEffect(() => { load(); }, []);

  const pickPreset = (key) => {
    const { from: f, to: t } = datePreset(key);
    setFrom(f); setTo(t); load(f, t);
  };

  const categorySlices = useMemo(() => (d ? topSlices(d.categorySales, MAX_PIE_SLICES) : []), [d]);

  if (!d) return <Empty text="Loading dashboard..." />;

  return (
    <div>
      <PageHeader title="Business Dashboard" />
      <div className="card mb-6 flex flex-wrap items-end gap-3">
        <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <button className="btn-primary" onClick={() => load()}>Apply</button>
        <DatePresetBar onPick={pickPreset} />
      </div>
      <p className="text-xs text-slate-400 -mt-4 mb-6">
        Date range applies to Total Sales, Purchases, Profit, Expenses, Other Income, Cash in Hand, Bank Balance, Receivables, Payables, Repair Jobs and the charts below. Today's figures, Total Stock Value, Low Stock Products and the 14-day trend always reflect right now - there's no historical daily stock snapshot to filter.
      </p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Today's Sales" value={money(d.todaySales)} color="blue" />
        <StatCard label="Today's Purchases" value={money(d.todayPurchases)} color="amber" />
        <StatCard label="Total Sales Revenue" value={money(d.totalSales)} color="blue" />
        <StatCard label="Gross Profit" value={money(d.grossProfit)} color="green" />
        <StatCard label="Net Profit" value={money(d.netProfit)} color={d.netProfit >= 0 ? "green" : "red"} />
        <StatCard label="Total Stock Value" value={money(d.stockValue)} />
        <StatCard label="Cash in Hand" value={money(d.cashInHand)} />
        <StatCard label="Bank Balance" value={money(d.bankBalance)} />
        {(d.methodBalances || []).map((m) => (
          <StatCard key={m.method} label={m.method} value={money(m.balance)} />
        ))}
        <StatCard label="Customer Receivables" value={money(d.receivables)} color="amber" />
        <StatCard label="Supplier Payables" value={money(d.payables)} color="red" />
        <StatCard label="Total Expenses" value={money(d.totalExpenses)} />
        <StatCard label="Other Income" value={money(d.otherIncome)} color="green" />
        <StatCard label="Low Stock Products" value={d.lowStockCount} color={d.lowStockCount > 0 ? "red" : "slate"} />
        <StatCard label="Pending Repair Jobs" value={d.pendingRepairs} color="amber" />
        <StatCard label="Completed Repair Jobs" value={d.completedRepairs} color="green" />
        <StatCard label="Total Purchase Amount" value={money(d.totalPurchases)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-600 mb-3">Daily Sales (Last 14 Days)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={d.dailySales}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="date" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip formatter={(v) => money(v)} />
              <Line type="monotone" dataKey="total" stroke="#2563eb" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-600 mb-3">Category-wise Sales</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={categorySlices} dataKey="value" nameKey="name" outerRadius={80}>
                {categorySlices.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v) => money(v)} />
              <Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-600 mb-3">Top Selling Products</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={d.topProducts} margin={{ top: 24 }}>
              <XAxis dataKey="name" fontSize={11} interval={0} angle={-20} textAnchor="end" height={60} />
              <YAxis type="number" fontSize={11} />
              <Tooltip formatter={(v) => money(v)} />
              <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-600 mb-3">Low Stock Alerts</h3>
          {d.lowStock.length === 0 ? <Empty text="All products are well stocked." /> : (
            <table className="data-table">
              <thead><tr><th>Product</th><th>Stock</th><th>Min Alert</th></tr></thead>
              <tbody>
                {d.lowStock.map((p) => (
                  <tr key={p.id}><td>{p.name}</td><td className="text-red-600 font-medium">{p.currentStock}</td><td>{p.minStockAlert}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
