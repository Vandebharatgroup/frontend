import { useEffect, useMemo, useState } from "react";
import { money, fmtDate } from "../api.js";
import { SalesService } from "../services/sales.service.js";
import { PurchasesService } from "../services/purchases.service.js";
import { PaymentsService } from "../services/payments.service.js";
import { PageHeader, Modal, Empty, Badge, Pagination, usePagination, SearchInput, DatePresetBar, datePreset, StatCard } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { Wallet } from "lucide-react";

export default function Payments() {
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [payments, setPayments] = useState([]);
  const [tab, setTab] = useState("receivable");
  const [modal, setModal] = useState(null);
  const toast = useToast();

  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const load = () => { SalesService.getAll().then(setSales); PurchasesService.getAll().then(setPurchases); PaymentsService.getAll().then((d) => setPayments([...d].reverse())); };
  useEffect(() => { load(); }, []);
  const pickPreset = (key) => { const { from: f, to: t } = datePreset(key); setFrom(f); setTo(t); };
  const inRange = (d) => (!from || d >= from) && (!to || d <= to);

  const dueSales = useMemo(() => sales.filter((s) => s.remaining > 0 && inRange(s.date) && (!q || [s.invoiceNo, s.customerName].join(" ").toLowerCase().includes(q.toLowerCase()))), [sales, q, from, to]);
  const duePurchases = useMemo(() => purchases.filter((p) => p.remaining > 0 && inRange(p.date) && (!q || [p.invoiceNo, p.supplierName].join(" ").toLowerCase().includes(q.toLowerCase()))), [purchases, q, from, to]);
  const filteredPayments = useMemo(() => payments.filter((p) => inRange(p.date) && (!q || [p.partyName, p.refType].join(" ").toLowerCase().includes(q.toLowerCase()))), [payments, q, from, to]);
  const totalReceivable = useMemo(() => dueSales.reduce((s, x) => s + Number(x.remaining), 0), [dueSales]);
  const totalPayable = useMemo(() => duePurchases.reduce((s, x) => s + Number(x.remaining), 0), [duePurchases]);
  const dueSalesPg = usePagination(dueSales);
  const duePurchasesPg = usePagination(duePurchases);
  const paymentsPg = usePagination(filteredPayments);

  const record = async () => {
    try {
      await PaymentsService.create(modal);
      toast.success("Payment recorded");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <PageHeader title="Payments & Dues" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Receivable" value={money(totalReceivable)} color={totalReceivable > 0 ? "red" : "slate"} />
        <StatCard label="Total Payable" value={money(totalPayable)} color={totalPayable > 0 ? "amber" : "slate"} />
        <StatCard label="Payments Recorded" value={filteredPayments.length} />
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        <button className={`btn-secondary ${tab === "receivable" ? "ring-2 ring-brand-500" : ""}`} onClick={() => setTab("receivable")}>Customer Receivables</button>
        <button className={`btn-secondary ${tab === "payable" ? "ring-2 ring-brand-500" : ""}`} onClick={() => setTab("payable")}>Supplier Payables</button>
        <button className={`btn-secondary ${tab === "history" ? "ring-2 ring-brand-500" : ""}`} onClick={() => setTab("history")}>Payment History</button>
      </div>
      <div className="card mb-4 flex flex-wrap items-end gap-3">
        <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <DatePresetBar onPick={pickPreset} />
      </div>
      <SearchInput value={q} onChange={setQ} placeholder="Search by invoice, customer, or supplier..." />

      {tab === "receivable" && (
        <div className="card overflow-x-auto">
          {dueSales.length === 0 ? <Empty text="No outstanding customer dues found." /> : (
            <>
              <table className="data-table">
                <thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Total</th><th>Due</th><th></th></tr></thead>
                <tbody>
                  {dueSalesPg.pageItems.map((s) => (
                    <tr key={s.id}>
                      <td>{s.invoiceNo}</td><td>{s.customerName}</td><td>{fmtDate(s.date)}</td><td>{money(s.total)}</td>
                      <td><Badge text={money(s.remaining)} color="red" /></td>
                      <td><button className="btn-secondary" onClick={() => setModal({ partyType: "customer", partyId: s.customerId, refType: "sale", refId: s.id, amount: s.remaining, method: "Cash" })}><Wallet size={14} />Receive</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination page={dueSalesPg.page} totalPages={dueSalesPg.totalPages} onChange={dueSalesPg.setPage} total={dueSalesPg.total} pageSize={10} start={dueSalesPg.start} />
            </>
          )}
        </div>
      )}

      {tab === "payable" && (
        <div className="card overflow-x-auto">
          {duePurchases.length === 0 ? <Empty text="No outstanding supplier dues found." /> : (
            <>
              <table className="data-table">
                <thead><tr><th>Invoice</th><th>Supplier</th><th>Date</th><th>Total</th><th>Due</th><th></th></tr></thead>
                <tbody>
                  {duePurchasesPg.pageItems.map((p) => (
                    <tr key={p.id}>
                      <td>{p.invoiceNo}</td><td>{p.supplierName}</td><td>{fmtDate(p.date)}</td><td>{money(p.total)}</td>
                      <td><Badge text={money(p.remaining)} color="red" /></td>
                      <td><button className="btn-secondary" onClick={() => setModal({ partyType: "supplier", partyId: p.supplierId, refType: "purchase", refId: p.id, amount: p.remaining, method: "Cash" })}><Wallet size={14} />Pay</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination page={duePurchasesPg.page} totalPages={duePurchasesPg.totalPages} onChange={duePurchasesPg.setPage} total={duePurchasesPg.total} pageSize={10} start={duePurchasesPg.start} />
            </>
          )}
        </div>
      )}

      {tab === "history" && (
        <div className="card overflow-x-auto">
          {filteredPayments.length === 0 ? <Empty text="No payments found." /> : (
            <>
              <table className="data-table">
                <thead><tr><th>Type</th><th>Party</th><th>Amount</th><th>Method</th><th>Date</th><th>Reference</th></tr></thead>
                <tbody>
                  {paymentsPg.pageItems.map((p) => (
                    <tr key={p.id}>
                      <td><Badge text={p.type === "payment_in" ? "Received" : "Paid"} color={p.type === "payment_in" ? "green" : "amber"} /></td>
                      <td>{p.partyName}</td><td>{money(p.amount)}</td><td>{p.method}</td><td>{fmtDate(p.date)}</td><td>{p.refType}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination page={paymentsPg.page} totalPages={paymentsPg.totalPages} onChange={paymentsPg.setPage} total={paymentsPg.total} pageSize={10} start={paymentsPg.start} />
            </>
          )}
        </div>
      )}

      {modal && (
        <Modal title="Record Payment" onClose={() => setModal(null)}>
          <label className="label">Amount</label>
          <input type="number" className="input mb-3" value={modal.amount} onChange={(e) => setModal({ ...modal, amount: +e.target.value })} />
          <label className="label">Method</label>
          <select className="input mb-4" value={modal.method} onChange={(e) => setModal({ ...modal, method: e.target.value })}>
            {["Cash", "UPI", "Bank Transfer", "Card"].map((m) => <option key={m}>{m}</option>)}
          </select>
          <button className="btn-primary w-full justify-center" onClick={record}>Record Payment</button>
        </Modal>
      )}
    </div>
  );
}
