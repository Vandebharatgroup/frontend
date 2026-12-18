import { useEffect, useMemo, useState } from "react";
import { money } from "../api.js";
import { ProductsService } from "../services/products.service.js";
import { CategoriesService } from "../services/categories.service.js";
import { SuppliersService } from "../services/suppliers.service.js";
import { PageHeader, Modal, Empty, Badge, Pagination, usePagination, StatCard } from "../components/Common.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/ConfirmDialog.jsx";
import { Plus, Trash2, Pencil, Search } from "lucide-react";

const empty = {
  name: "", categoryId: "", brand: "", modelNumber: "", sku: "", barcode: "", description: "",
  purchasePrice: 0, sellingPrice: 0, wholesalePrice: 0, minSellingPrice: 0, mrp: 0, gstRate: 18,
  hsnCode: "", openingStock: 0, minStockAlert: 2, warrantyMonths: 6, condition: "New",
  supplierId: "", isPhone: false, imei: ""
};

export default function Products() {
  const [list, setList] = useState([]);
  const [cats, setCats] = useState([]);
  const [sups, setSups] = useState([]);
  const [modal, setModal] = useState(null);
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [err, setErr] = useState("");
  const toast = useToast();
  const confirm = useConfirm();

  const load = () => ProductsService.getAll().then(setList);
  useEffect(() => { load(); CategoriesService.getAll().then(setCats); SuppliersService.getAll().then(setSups); }, []);

  const filtered = useMemo(() => list.filter((p) => {
    const matchQ = !q || [p.name, p.sku, p.barcode, p.modelNumber, p.imei].join(" ").toLowerCase().includes(q.toLowerCase());
    const matchCat = !catFilter || p.categoryId === catFilter;
    return matchQ && matchCat;
  }), [list, q, catFilter]);
  const { page, setPage, totalPages, pageItems, total, start } = usePagination(filtered);

  const catName = (id) => (cats.find((c) => c.id === id) || {}).name || "-";
  const lowStockCount = useMemo(() => list.filter((p) => p.currentStock <= p.minStockAlert).length, [list]);
  const stockValue = useMemo(() => list.reduce((s, p) => s + Number(p.currentStock) * Number(p.purchasePrice), 0), [list]);

  const save = async () => {
    setErr("");
    if (!modal.name.trim()) { setErr("Product Name is required"); return; }
    if (modal.isPhone && !modal.imei.trim()) { setErr("IMEI Number is required for phones"); return; }
    try {
      const body = { ...modal, imeis: modal.isPhone && modal.imei ? [modal.imei] : [] };
      if (modal.id) {
        await ProductsService.update(modal.id, body);
        const delta = modal.openingStock - modal._originalStock;
        if (delta !== 0) await ProductsService.adjustStock(modal.id, { qty: delta, reason: "Manual correction via Edit Product" });
      } else {
        await ProductsService.create(body);
      }
      toast.success(modal.id ? "Product updated" : "Product added");
      setModal(null); load();
    } catch (e) { setErr(e.message); toast.error(e.message); }
  };
  const remove = async (id) => {
    if (!(await confirm("Delete this product? This cannot be undone."))) return;
    try {
      await ProductsService.remove(id);
      toast.success("Product deleted");
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <PageHeader title="Products & Inventory" action={
        <button className="btn-primary" onClick={() => setModal({ ...empty })}><Plus size={16} />Add Product</button>
      } />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Products" value={list.length} />
        <StatCard label="Low Stock" value={lowStockCount} color={lowStockCount > 0 ? "red" : "slate"} />
        <StatCard label="Total Stock Value" value={money(stockValue)} color="blue" />
      </div>
      <div className="flex gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
          <input className="input pl-8" placeholder="Search name, SKU, barcode, IMEI..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input max-w-xs" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="">All Categories</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="card overflow-x-auto">
        {filtered.length === 0 ? <Empty text="No products found." /> : (
          <>
            <table className="data-table">
              <thead><tr><th>Product</th><th>Category</th><th>SKU</th><th>Stock</th><th>Purchase</th><th>Selling</th><th>GST</th><th></th></tr></thead>
              <tbody>
                {pageItems.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-slate-400">{p.brand} {p.condition !== "New" && <Badge text={p.condition} color="amber" />}</div>
                    </td>
                    <td>{catName(p.categoryId)}</td>
                    <td>{p.sku}</td>
                    <td>{p.currentStock <= p.minStockAlert ? <Badge text={p.currentStock} color="red" /> : p.currentStock}</td>
                    <td>{money(p.purchasePrice)}</td>
                    <td>{money(p.sellingPrice)}</td>
                    <td>{p.gstRate}%</td>
                    <td className="text-right whitespace-nowrap">
                      <button className="text-slate-400 hover:text-brand-600 mr-2" onClick={() => setModal({ ...empty, ...p, openingStock: p.currentStock, _originalStock: p.currentStock, imei: (p.imeis || [])[0] || "" })}><Pencil size={15} /></button>
                      <button className="text-slate-400 hover:text-red-600" onClick={() => remove(p.id)}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} total={total} pageSize={10} start={start} />
          </>
        )}
      </div>

      {modal && (
        <Modal
          title={modal.id ? "Edit Product" : "Add Product"}
          onClose={() => setModal(null)}
          wide
          footer={<button className="btn-primary w-full justify-center" onClick={save}>Save Product</button>}
        >
          {err && <div className="bg-red-50 text-red-600 text-sm p-2 rounded mb-3">{err}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="label">Product Name <span className="text-red-500">*</span></label><input className="input" value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} /></div>
            <div><label className="label">Category</label>
              <select className="input" value={modal.categoryId} onChange={(e) => setModal({ ...modal, categoryId: e.target.value })}>
                <option value="">Select</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className="label">Brand</label><input className="input" value={modal.brand} onChange={(e) => setModal({ ...modal, brand: e.target.value })} /></div>
            <div><label className="label">Model Number</label><input className="input" value={modal.modelNumber} onChange={(e) => setModal({ ...modal, modelNumber: e.target.value })} /></div>
            <div><label className="label">SKU</label><input className="input" value={modal.sku} onChange={(e) => setModal({ ...modal, sku: e.target.value })} /></div>
            <div><label className="label">Barcode</label><input className="input" value={modal.barcode} onChange={(e) => setModal({ ...modal, barcode: e.target.value })} /></div>
            <div><label className="label">Purchase Price</label><input type="number" className="input" value={modal.purchasePrice} onChange={(e) => setModal({ ...modal, purchasePrice: +e.target.value })} /></div>
            <div><label className="label">Selling Price</label><input type="number" className="input" value={modal.sellingPrice} onChange={(e) => setModal({ ...modal, sellingPrice: +e.target.value })} /></div>
            <div><label className="label">Wholesale Price</label><input type="number" className="input" value={modal.wholesalePrice} onChange={(e) => setModal({ ...modal, wholesalePrice: +e.target.value })} /></div>
            <div><label className="label">MRP</label><input type="number" className="input" value={modal.mrp} onChange={(e) => setModal({ ...modal, mrp: +e.target.value })} /></div>
            <div><label className="label">GST Rate (%)</label><input type="number" className="input" value={modal.gstRate} onChange={(e) => setModal({ ...modal, gstRate: +e.target.value })} /></div>
            <div><label className="label">HSN Code</label><input className="input" value={modal.hsnCode} onChange={(e) => setModal({ ...modal, hsnCode: e.target.value })} /></div>
            <div><label className="label">{modal.id ? "Current Stock" : "Opening Stock"}</label><input type="number" className="input" value={modal.openingStock} onChange={(e) => setModal({ ...modal, openingStock: +e.target.value })} />
              {modal.id && <p className="text-xs text-slate-400 mt-1">Changing this records a stock adjustment, not a new purchase.</p>}
            </div>
            <div><label className="label">Min Stock Alert</label><input type="number" className="input" value={modal.minStockAlert} onChange={(e) => setModal({ ...modal, minStockAlert: +e.target.value })} /></div>
            <div><label className="label">Condition</label>
              <select className="input" value={modal.condition} onChange={(e) => setModal({ ...modal, condition: e.target.value })}>
                {["New", "Used", "Refurbished", "Damaged"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div><label className="label">Supplier</label>
              <select className="input" value={modal.supplierId} onChange={(e) => setModal({ ...modal, supplierId: e.target.value })}>
                <option value="">Select</option>
                {sups.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="col-span-2 flex items-center gap-2">
              <input type="checkbox" checked={modal.isPhone} onChange={(e) => setModal({ ...modal, isPhone: e.target.checked })} id="isPhone" />
              <label htmlFor="isPhone" className="text-sm">This is a mobile phone (track by IMEI)</label>
            </div>
            {!!modal.isPhone && (
              <div className="col-span-2"><label className="label">IMEI Number <span className="text-red-500">*</span></label><input className="input" value={modal.imei} onChange={(e) => setModal({ ...modal, imei: e.target.value })} /></div>
            )}
            <div className="col-span-2"><label className="label">Description</label><input className="input" value={modal.description} onChange={(e) => setModal({ ...modal, description: e.target.value })} /></div>
          </div>
        </Modal>
      )}
    </div>
  );
}
