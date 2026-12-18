import { useEffect, useMemo, useState } from "react";
import { money, fmtDate } from "../api.js";
import { SuppliersService } from "../services/suppliers.service.js";
import { PurchasesService } from "../services/purchases.service.js";
import { PageHeader, Modal, Empty, Badge, Pagination, usePagination, StatCard } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Plus, Trash2, Pencil, Search } from "lucide-react";

const empty = { name: "", contactPerson: "", phone: "", altPhone: "", email: "", gstin: "", address: "", openingBalance: 0, notes: "" };

export default function Suppliers() {
  const [list, setList] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [modal, setModal] = useState(null);
  const [view, setView] = useState(null);
  const [q, setQ] = useState("");
  const toast = useToast();
  const confirm = useConfirm();

  const load = () => SuppliersService.getAll().then(setList);
  useEffect(() => { load(); PurchasesService.getAll().then(setPurchases); }, []);

  const filtered = useMemo(() => list.filter((s) => !q || [s.name, s.phone, s.email].join(" ").toLowerCase().includes(q.toLowerCase())), [list, q]);
  const { page, setPage, totalPages, pageItems, total, start } = usePagination(filtered);

  const stats = (id) => {
    const rows = purchases.filter((p) => p.supplierId === id);
    return { total: rows.reduce((s, x) => s + Number(x.total), 0), due: rows.reduce((s, x) => s + Math.max(Number(x.remaining), 0), 0) };
  };

  const totalPayable = useMemo(() => list.reduce((s, x) => s + stats(x.id).due, 0), [list, purchases]);
  const totalPurchased = useMemo(() => purchases.reduce((s, p) => s + Number(p.total), 0), [purchases]);

  const save = async () => {
    if (!modal.name?.trim()) return;
    try {
      if (modal.id) await SuppliersService.update(modal.id, modal); else await SuppliersService.create(modal);
      toast.success(modal.id ? "Supplier updated" : "Supplier added");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
  };
  const remove = async (id) => {
    if (await confirm("Delete this supplier? This cannot be undone.")) {
      await SuppliersService.remove(id); toast.success("Supplier deleted"); load();
    }
  };

  return (
    <div>
      <PageHeader title="Suppliers" action={<button className="btn-primary" onClick={() => setModal({ ...empty })}><Plus size={16} />Add Supplier</button>} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Suppliers" value={list.length} />
        <StatCard label="Total Payable" value={money(totalPayable)} color={totalPayable > 0 ? "red" : "slate"} />
        <StatCard label="Total Purchases" value={money(totalPurchased)} color="blue" />
      </div>
      <div className="relative max-w-sm mb-4">
        <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
        <input className="input pl-8" placeholder="Search suppliers..." value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="card overflow-x-auto">
        {filtered.length === 0 ? <Empty text="No suppliers." /> : (
          <>
            <table className="data-table">
              <thead><tr><th>Name</th><th>Phone</th><th>Total Purchases</th><th>Payable</th><th></th></tr></thead>
              <tbody>
                {pageItems.map((s) => {
                  const st = stats(s.id);
                  return (
                    <tr key={s.id}>
                      <td className="font-medium cursor-pointer text-brand-600" onClick={() => setView(s)}>{s.name}</td>
                      <td>{s.phone}</td>
                      <td>{money(st.total)}</td>
                      <td>{st.due > 0 ? <Badge text={money(st.due)} color="red" /> : "-"}</td>
                      <td className="text-right whitespace-nowrap">
                        <button className="text-slate-400 hover:text-brand-600 mr-2" onClick={() => setModal(s)}><Pencil size={15} /></button>
                        <button className="text-slate-400 hover:text-red-600" onClick={() => remove(s.id)}><Trash2 size={15} /></button>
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
        <Modal title={modal.id ? "Edit Supplier" : "Add Supplier"} onClose={() => setModal(null)}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="col-span-2"><label className="label">Name</label><input className="input" value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} /></div>
            <div><label className="label">Contact Person</label><input className="input" value={modal.contactPerson} onChange={(e) => setModal({ ...modal, contactPerson: e.target.value })} /></div>
            <div><label className="label">Phone</label><input className="input" value={modal.phone} onChange={(e) => setModal({ ...modal, phone: e.target.value })} /></div>
            <div><label className="label">Email</label><input className="input" value={modal.email} onChange={(e) => setModal({ ...modal, email: e.target.value })} /></div>
            <div><label className="label">GSTIN</label><input className="input" value={modal.gstin} onChange={(e) => setModal({ ...modal, gstin: e.target.value })} /></div>
            <div className="col-span-2"><label className="label">Address</label><input className="input" value={modal.address} onChange={(e) => setModal({ ...modal, address: e.target.value })} /></div>
          </div>
          <button className="btn-primary w-full justify-center mt-4" onClick={save}>Save</button>
        </Modal>
      )}

      {view && (
        <Modal title={`${view.name} - Purchase History`} onClose={() => setView(null)} wide>
          <table className="data-table">
            <thead><tr><th>Invoice</th><th>Date</th><th>Total</th><th>Paid</th><th>Due</th></tr></thead>
            <tbody>
              {purchases.filter((p) => p.supplierId === view.id).map((p) => (
                <tr key={p.id}><td>{p.invoiceNo}</td><td>{fmtDate(p.date)}</td><td>{money(p.total)}</td><td>{money(p.amountPaid)}</td><td>{money(p.remaining)}</td></tr>
              ))}
            </tbody>
          </table>
        </Modal>
      )}
    </div>
  );
}
