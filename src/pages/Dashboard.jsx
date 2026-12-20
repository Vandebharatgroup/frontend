import { useEffect, useMemo, useState } from "react";
import { money, fmtDate } from "../api.js";
import { DashboardService } from "../services/dashboard.service.js";
import { CashTransfersService } from "../services/cashTransfers.service.js";
import { PageHeader, StatCard, Empty, DatePresetBar, datePreset, Modal } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Trash2, ArrowRightLeft, ChevronDown, ChevronUp } from "lucide-react";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, Legend, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const TRANSFER_METHODS = ["Cash", "UPI", "Card", "Bank Transfer"];
const emptyTransfer = { fromMethod: "Cash", toMethod: "UPI", amount: 0, date: new Date().toISOString().slice(0, 10), note: "" };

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
  const [transfers, setTransfers] = useState([]);
  const [transferModal, setTransferModal] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();

  const load = (f = from, t = to) => DashboardService.get(f, t).then(setD);
  const loadTransfers = () => CashTransfersService.getAll().then(setTransfers);
  useEffect(() => { load(); loadTransfers(); }, []);

  const pickPreset = (key) => {
    const { from: f, to: t } = datePreset(key);
    setFrom(f); setTo(t); load(f, t);
  };

  const saveTransfer = async () => {
    if (!transferModal.amount || transferModal.amount <= 0) return toast.error("Enter an amount greater than 0");
    if (transferModal.fromMethod === transferModal.toMethod) return toast.error("From and To must be different methods");
    try {
      await CashTransfersService.create(transferModal);
      toast.success("Transfer recorded");
      setTransferModal(null);
      load(); loadTransfers();
    } catch (e) { toast.error(e.message); }
  };
  const removeTransfer = async (id) => {
    if (await confirm("Delete this transfer? This cannot be undone.")) {
      await CashTransfersService.remove(id);
      toast.success("Transfer deleted");
      load(); loadTransfers();
    }
  };

  const categorySlices = useMemo(() => (d ? topSlices(d.categorySales, MAX_PIE_SLICES) : []), [d]);

  const methodBalance = (method) => {
    if (!d) return 0;
    if (method === "Cash") return d.cashInHand;
    return (d.methodBalances || []).find((m) => m.method === method)?.balance ?? 0;
  };

  if (!d) return <Empty text="Loading dashboard..." />;

  return (
    <div>
      <PageHeader title="Business Dashboard" />
      <div className="card mb-6 flex flex-wrap items-end gap-3">
        <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <button className="btn-primary" onClick={() => load()}>Apply</button>
        <DatePresetBar onPick={pickPreset} />
        <button className="btn-secondary ml-auto" onClick={() => setTransferModal({ ...emptyTransfer })}>
          <ArrowRightLeft size={16} />Transfer Funds
        </button>
      </div>
      <p className="text-xs text-slate-400 -mt-4 mb-6">
        Date range applies to Total Sales, Purchases, Profit, Other Income, Cash in Hand, Receivables, Payables, Repair Jobs and the charts below. Today's figures, Total Stock Value, Low Stock Products and the 14-day trend always reflect right now - there's no historical daily stock snapshot to filter.
        Net Profit, Gross Profit and the Cash in Hand / UPI / Card / Bank Transfer balances reflect sales and repair payments only - Expenses and Investment never affect them and are reported separately below under Investments & Expenses, which always shows all-time totals regardless of the date range above.
      </p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <StatCard label="Today's Sales" value={money(d.todaySales)} color="blue" />
        <StatCard label="Total Sales Revenue" value={money(d.totalSales)} color="blue" />
        <StatCard label="Net Profit" value={money(d.netProfit)} color={d.netProfit >= 0 ? "green" : "red"} />
        <StatCard label="Cash in Hand" value={money(d.cashInHand)} />
      </div>

      <button className="btn-secondary mb-6" onClick={() => setShowDetails((v) => !v)}>
        {showDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        {showDetails ? "Hide Details" : "Show More Details"}
      </button>

      {showDetails && (
        <div className="mb-6 space-y-5">
          <div>
            <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Profit & Expenses</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="Gross Profit" value={money(d.grossProfit)} color="green" />
              <StatCard label="Other Income" value={money(d.otherIncome)} color="green" />
              <StatCard label="Today's Purchases" value={money(d.todayPurchases)} color="amber" />
              <StatCard label="Total Purchase Amount" value={money(d.totalPurchases)} />
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Cash & Bank (Sales Only)</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(d.methodBalances || []).map((m) => (
                <StatCard key={m.method} label={m.method} value={money(m.balance)} />
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Investments & Expenses</h4>
            <p className="text-xs text-slate-400 mb-2">Capital the owner puts in or takes out, and business overhead paid out - kept separate from sales cash above. These figures are always all-time (not affected by the date range picker), since investment is capital that accumulates and gets spent down over the business's whole life, not a period flow like sales.</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="Total Investment (All Time)" value={money(d.totalInvestment)} color="blue" hint="Capital in - not counted as profit" />
              <StatCard label="Total Expenses (All Time)" value={money(d.totalExpenses)} color="red" />
              <StatCard label="Bank Balance" value={money(d.bankBalance)} hint="Remaining investment balance (Investment - Expenses) on non-cash methods" />
              {(d.investmentExpenseByMethod || []).map((m) => (
                <StatCard key={m.method} label={`${m.method} (Investment - Expenses)`} value={money(m.net)} color={m.net >= 0 ? "green" : "red"} />
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Receivables & Payables</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="Customer Receivables" value={money(d.receivables)} color="amber" />
              <StatCard label="Supplier Payables" value={money(d.payables)} color="red" />
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Inventory</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="Total Stock Value" value={money(d.stockValue)} />
              <StatCard label="Low Stock Products" value={d.lowStockCount} color={d.lowStockCount > 0 ? "red" : "slate"} />
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Repairs</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="Pending Repair Jobs" value={d.pendingRepairs} color="amber" />
              <StatCard label="Completed Repair Jobs" value={d.completedRepairs} color="green" />
              <StatCard label="Repair Revenue" value={money(d.repairRevenue)} color="green" />
            </div>
          </div>
        </div>
      )}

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

      <div className="card mt-6">
        <h3 className="text-sm font-semibold text-slate-600 mb-3">Recent Transfers</h3>
        {transfers.length === 0 ? <Empty text="No transfers recorded yet." /> : (
          <table className="data-table">
            <thead><tr><th>Date</th><th>From</th><th>To</th><th>Amount</th><th>Note</th><th></th></tr></thead>
            <tbody>
              {transfers.map((t) => (
                <tr key={t.id}>
                  <td>{fmtDate(t.date)}</td><td>{t.fromMethod}</td><td>{t.toMethod}</td><td>{money(t.amount)}</td><td>{t.note}</td>
                  <td><button onClick={() => removeTransfer(t.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {transferModal && (
        <Modal title="Transfer Funds" onClose={() => setTransferModal(null)}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="label">From</label>
              <select className="input" value={transferModal.fromMethod} onChange={(e) => setTransferModal({ ...transferModal, fromMethod: e.target.value })}>
                {TRANSFER_METHODS.map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div><label className="label">To</label>
              <select className="input" value={transferModal.toMethod} onChange={(e) => setTransferModal({ ...transferModal, toMethod: e.target.value })}>
                {TRANSFER_METHODS.map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Amount</label>
              <input type="number" className="input" value={transferModal.amount} onChange={(e) => setTransferModal({ ...transferModal, amount: +e.target.value })} />
              <p className="text-xs text-slate-400 mt-1">Available in {transferModal.fromMethod}: {money(methodBalance(transferModal.fromMethod))}</p>
            </div>
            <div><label className="label">Date</label><input type="date" className="input" value={transferModal.date} onChange={(e) => setTransferModal({ ...transferModal, date: e.target.value })} /></div>
            <div className="col-span-2"><label className="label">Note (optional)</label><input className="input" value={transferModal.note} onChange={(e) => setTransferModal({ ...transferModal, note: e.target.value })} /></div>
          </div>
          <p className="text-xs text-slate-400 mt-3">This only credits the destination method - Cash in Hand is not reduced for cash deposits.</p>
          <button className="btn-primary w-full justify-center mt-4" onClick={saveTransfer}>Save</button>
        </Modal>
      )}
    </div>
  );
}
