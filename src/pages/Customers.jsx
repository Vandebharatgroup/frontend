import { useEffect, useMemo, useState } from "react";
import { money, fmtDate } from "../api.js";
import { CustomersService } from "../services/customers.service.js";
import { SalesService } from "../services/sales.service.js";
import { PageHeader, Modal, Empty, Badge, Pagination, usePagination, StateSelect, StatCard } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Plus, Trash2, Pencil, Search } from "lucide-react";

const empty = { name: "", phone: "", altPhone: "", email: "", gstin: "", billingAddress: "", city: "", state: "", pinCode: "", group: "Retail", creditLimit: 0, openingBalance: 0, notes: "" };

export default function Customers() {
  const [list, setList] = useState([]);
  const [sales, setSales] = useState([]);
  const [modal, setModal] = useState(null);
  const [view, setView] = useState(null);
  const [q, setQ] = useState("");
  const toast = useToast();
  const confirm = useConfirm();

  const load = () => CustomersService.getAll().then(setList);
  useEffect(() => { load(); SalesService.getAll().then(setSales); }, []);

  const filtered = useMemo(() => list.filter((c) => !q || [c.name, c.phone, c.email].join(" ").toLowerCase().includes(q.toLowerCase())), [list, q]);
  const { page, setPage, totalPages, pageItems, total, start } = usePagination(filtered);

  const stats = (id) => {
    const rows = sales.filter((s) => s.customerId === id);
    const total = rows.reduce((s, x) => s + (x.status !== "return" ? Number(x.total) : 0), 0);
    const due = rows.reduce((s, x) => s + Math.max(x.remaining, 0), 0);
    return { total, due, count: rows.length };
  };

  const totalDue = useMemo(() => list.reduce((s, c) => s + stats(c.id).due, 0), [list, sales]);
  const vipCount = useMemo(() => list.filter((c) => c.group === "VIP").length, [list]);

  const findByPhone = (phone, excludeId) => {
    const p = (phone || "").trim();
    if (!p) return null;
    return list.find((c) => c.id !== excludeId && (c.phone || "").trim() === p) || null;
  };

  const save = async () => {
    if (!modal.name?.trim()) return toast.error("Name is required");
    if (!modal.state) return toast.error("State is required");
    const dup = findByPhone(modal.phone, modal.id);
    if (dup) return toast.error(`Customer already exists: ${dup.name} (${dup.phone})`);
    try {
      if (modal.id) await CustomersService.update(modal.id, modal); else await CustomersService.create(modal);
      toast.success(modal.id ? "Customer updated" : "Customer added");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
  };
  const remove = async (id) => {
    if (await confirm("Delete this customer? This cannot be undone.")) {
      await CustomersService.remove(id); toast.success("Customer deleted"); load();
    }
  };

  return (
    <div>
      <PageHeader title="Customers" action={<button className="btn-primary" onClick={() => setModal({ ...empty })}><Plus size={16} />Add Customer</button>} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Customers" value={list.length} />
        <StatCard label="Total Outstanding Due" value={money(totalDue)} color={totalDue > 0 ? "red" : "slate"} />
        <StatCard label="VIP Customers" value={vipCount} color="amber" />
      </div>
      <div className="relative max-w-sm mb-4">
        <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
        <input className="input pl-8" placeholder="Search customers..." value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="card overflow-x-auto">
        {filtered.length === 0 ? <Empty text="No customers." /> : (
          <>
            <table className="data-table">
              <thead><tr><th>Name</th><th>Phone</th><th>Group</th><th>Total Purchases</th><th>Due</th><th></th></tr></thead>
              <tbody>
                {pageItems.map((c) => {
                  const s = stats(c.id);
                  return (
                    <tr key={c.id}>
                      <td className="font-medium cursor-pointer text-brand-600" onClick={() => setView(c)}>{c.name}</td>
                      <td>{c.phone}</td>
                      <td><Badge text={c.group} color={c.group === "VIP" ? "amber" : "slate"} /></td>
                      <td>{money(s.total)}</td>
                      <td>{s.due > 0 ? <Badge text={money(s.due)} color="red" /> : "-"}</td>
                      <td className="text-right whitespace-nowrap">
                        <button className="text-slate-400 hover:text-brand-600 mr-2" onClick={() => setModal(c)}><Pencil size={15} /></button>
                        <button className="text-slate-400 hover:text-red-600" onClick={() => remove(c.id)}><Trash2 size={15} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} total={total} pageSize={10} start={start} />
          </>
        )}
      </div>

      {modal && (
        <Modal title={modal.id ? "Edit Customer" : "Add Customer"} onClose={() => setModal(null)}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="col-span-2"><label className="label">Name <span className="text-red-500">*</span></label><input className="input" value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} /></div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={modal.phone} onChange={(e) => setModal({ ...modal, phone: e.target.value })} />
              {findByPhone(modal.phone, modal.id) && (
                <p className="text-xs text-red-500 mt-1">Already added as "{findByPhone(modal.phone, modal.id).name}"</p>
              )}
            </div>
            <div><label className="label">Email</label><input className="input" value={modal.email} onChange={(e) => setModal({ ...modal, email: e.target.value })} /></div>
            <div><label className="label">GSTIN</label><input className="input" value={modal.gstin} onChange={(e) => setModal({ ...modal, gstin: e.target.value })} /></div>
            <div><label className="label">Group</label>
              <select className="input" value={modal.group} onChange={(e) => setModal({ ...modal, group: e.target.value })}>
                {["Retail", "Wholesale", "VIP", "Regular"].map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
            <div className="col-span-2"><label className="label">Billing Address</label><input className="input" value={modal.billingAddress} onChange={(e) => setModal({ ...modal, billingAddress: e.target.value })} /></div>
            <div><label className="label">City</label><input className="input" value={modal.city} onChange={(e) => setModal({ ...modal, city: e.target.value })} /></div>
            <div>
              <label className="label">State (for GST) <span className="text-red-500">*</span></label>
              <StateSelect value={modal.state} onChange={(v) => setModal({ ...modal, state: v })} />
              <p className="text-xs text-slate-400 mt-1">Same state as your shop = CGST+SGST. Different state = IGST.</p>
            </div>
            <div><label className="label">Credit Limit</label><input type="number" className="input" value={modal.creditLimit} onChange={(e) => setModal({ ...modal, creditLimit: +e.target.value })} /></div>
          </div>
          <button className="btn-primary w-full justify-center mt-4 disabled:opacity-50 disabled:cursor-not-allowed" disabled={!!findByPhone(modal.phone, modal.id)} onClick={save}>Save</button>
        </Modal>
      )}

      {view && (
        <Modal title={`${view.name} - Ledger`} onClose={() => setView(null)} wide>
          <p className="text-sm text-slate-500 mb-3">{view.phone} · {view.email}</p>
          <table className="data-table">
            <thead><tr><th>Invoice</th><th>Date</th><th>Total</th><th>Paid</th><th>Due</th></tr></thead>
            <tbody>
              {sales.filter((s) => s.customerId === view.id).map((s) => (
                <tr key={s.id}><td>{s.invoiceNo}</td><td>{fmtDate(s.date)}</td><td>{money(s.total)}</td><td>{money(s.amountPaid)}</td><td>{money(s.remaining)}</td></tr>
              ))}
            </tbody>
          </table>
        </Modal>
      )}
    </div>
  );
}
