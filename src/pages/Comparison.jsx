import { useEffect, useState } from "react";
import { money } from "../api.js";
import { ReportsService } from "../services/reports.service.js";
import { PageHeader, Empty } from "../components/Common.jsx";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";

function GrowthBadge({ value }) {
  const positive = value >= 0;
  return <span className={`text-xs font-semibold ${positive ? "text-emerald-600" : "text-red-600"}`}>{positive ? "▲" : "▼"} {Math.abs(value)}%</span>;
}

function CompareRow({ label, cur, prev, growth }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
      <span className="text-sm text-slate-600">{label}</span>
      <div className="flex items-center gap-3">
        <span className="text-xs text-slate-400">prev: {money(prev)}</span>
        <span className="font-medium">{money(cur)}</span>
        <GrowthBadge value={growth} />
      </div>
    </div>
  );
}

function Section({ title, data }) {
  if (!data) return null;
  const { current, previous, growth } = data;
  const chartData = [
    { name: "Sales", current: current.totalSales, previous: previous.totalSales },
    { name: "Purchases", current: current.totalPurchases, previous: previous.totalPurchases },
    { name: "Gross Profit", current: current.grossProfit, previous: previous.grossProfit },
    { name: "Net Profit", current: current.netProfit, previous: previous.netProfit },
    { name: "Expenses", current: current.totalExpenses, previous: previous.totalExpenses }
  ];
  return (
    <div className="card mb-5">
      <h3 className="text-sm font-semibold text-slate-700 mb-3">{title}</h3>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <CompareRow label="Sales Growth" cur={current.totalSales} prev={previous.totalSales} growth={growth.salesGrowth} />
          <CompareRow label="Purchase Growth" cur={current.totalPurchases} prev={previous.totalPurchases} growth={growth.purchaseGrowth} />
          <CompareRow label="Gross Profit Growth" cur={current.grossProfit} prev={previous.grossProfit} growth={growth.grossProfitGrowth} />
          <CompareRow label="Net Profit Growth" cur={current.netProfit} prev={previous.netProfit} growth={growth.netProfitGrowth} />
          <CompareRow label="Expense Growth" cur={current.totalExpenses} prev={previous.totalExpenses} growth={growth.expenseGrowth} />
          <CompareRow label="Repair Revenue Growth" cur={current.repairRevenue} prev={previous.repairRevenue} growth={growth.repairRevenueGrowth} />
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey="name" fontSize={11} />
            <YAxis fontSize={11} />
            <Tooltip formatter={(v) => money(v)} />
            <Legend />
            <Bar dataKey="previous" fill="#cbd5e1" name="Previous" radius={3} />
            <Bar dataKey="current" fill="#2563eb" name="Current" radius={3} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-100">
        <div>
          <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Top Products (Current Period)</h4>
          {current.topProducts.length === 0 ? <Empty text="No sales in this period." /> : (
            <ul className="text-sm space-y-1">{current.topProducts.map((p) => <li key={p.name} className="flex justify-between"><span>{p.name}</span><span>{money(p.value)}</span></li>)}</ul>
          )}
        </div>
        <div>
          <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Top Categories (Current Period)</h4>
          {current.topCategories.length === 0 ? <Empty text="No sales in this period." /> : (
            <ul className="text-sm space-y-1">{current.topCategories.map((c) => <li key={c.name} className="flex justify-between"><span>{c.name}</span><span>{money(c.value)}</span></li>)}</ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Comparison() {
  const [data, setData] = useState(null);

  useEffect(() => { ReportsService.getComparison().then(setData); }, []);
  if (!data) return <Empty text="Loading comparison..." />;

  return (
    <div>
      <PageHeader title="Monthly & Yearly Business Comparison" />
      <Section title="This Month vs Previous Month" data={data.month} />
      <Section title="This Year vs Previous Year" data={data.year} />
      <div className="card">
        <div className="flex justify-between text-sm"><span>Current Stock Value</span><span className="font-semibold">{money(data.stockValue)}</span></div>
      </div>
    </div>
  );
}
