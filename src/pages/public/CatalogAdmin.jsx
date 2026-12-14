import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { money } from "../../api.js";
import { CatalogSettingsService } from "../../services/catalogSettings.service.js";
import { CatalogSectionsService } from "../../services/catalogSections.service.js";
import { CatalogProductsService } from "../../services/catalogProducts.service.js";
import { Modal, Empty, Badge } from "../../components/Common.jsx";
import { useToast } from "../../components/Toast.jsx";
import { useConfirm } from "../../components/ConfirmDialog.jsx";
import { compressImage } from "../../utils/imageCompress.js";
import { Smartphone, Plus, Pencil, Trash2, ExternalLink, Search } from "lucide-react";

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

const TABS = ["Site Content", "Sections", "Products"];

export default function CatalogAdmin() {
  useEffect(() => { document.title = "Catalog Admin"; }, []);

  const [tab, setTab] = useState("Site Content");
  const [settings, setSettings] = useState(null);
  const [heroFile, setHeroFile] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [sections, setSections] = useState([]);
  const [products, setProducts] = useState([]);
  const [sectionModal, setSectionModal] = useState(null);
  const [productModal, setProductModal] = useState(null);
  const [productSectionFilter, setProductSectionFilter] = useState("all");
  const [productSearch, setProductSearch] = useState("");
  const [productImageFile, setProductImageFile] = useState(null);
  const [imageProcessing, setImageProcessing] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();

  const loadAll = () => {
    CatalogSettingsService.get().then(setSettings);
    CatalogSectionsService.getAll().then(setSections);
    CatalogProductsService.getAll().then(setProducts);
  };
  useEffect(() => { loadAll(); }, []);

  // Shared by the logo/hero/product image inputs: validates the picked file,
  // downscales + re-encodes it in the browser (so a multi-MB phone photo
  // doesn't get uploaded as-is - slow on mobile data, and can silently fail
  // against the server's upload size limit with no useful error), then
  // hands the result to the given setter.
  const handleImageSelect = async (file, setFile) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      return toast.error("Please choose an image file (JPEG, PNG, WebP or GIF).");
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return toast.error("That image is too large (max 15MB). Try a smaller photo.");
    }
    setImageProcessing(true);
    try {
      setFile(await compressImage(file));
    } catch {
      toast.error("Could not process that image. Try a different file.");
    } finally {
      setImageProcessing(false);
    }
  };

  const saveSettings = async () => {
    if (imageProcessing) return toast.error("Still processing the image, please wait a moment.");
    try {
      const updated = await CatalogSettingsService.update(settings, heroFile, logoFile);
      setSettings(updated); setHeroFile(null); setLogoFile(null);
      toast.success("Site content updated");
    } catch (e) { toast.error(e.message); }
  };

  const removeHeroImage = async () => {
    if (!(await confirm("Remove the hero background image? This deletes the file from the server."))) return;
    try {
      const updated = await CatalogSettingsService.deleteHeroImage();
      setSettings(updated); setHeroFile(null);
      toast.success("Hero image removed");
    } catch (e) { toast.error(e.message); }
  };

  const removeLogo = async () => {
    if (!(await confirm("Remove the site logo? This deletes the file from the server and falls back to the default."))) return;
    try {
      const updated = await CatalogSettingsService.deleteLogo();
      setSettings(updated); setLogoFile(null);
      toast.success("Logo removed");
    } catch (e) { toast.error(e.message); }
  };

  const saveSection = async () => {
    try {
      if (sectionModal.id) await CatalogSectionsService.update(sectionModal.id, sectionModal);
      else await CatalogSectionsService.create(sectionModal);
      toast.success("Section saved");
      setSectionModal(null); loadAll();
    } catch (e) { toast.error(e.message); }
  };
  const removeSection = async (s) => {
    if (await confirm(`Delete section "${s.title}"? Products in it will be kept but unassigned.`)) {
      await CatalogSectionsService.remove(s.id); toast.success("Section deleted"); loadAll();
    }
  };

  const saveProduct = async () => {
    if (!productModal.name) return toast.error("Product name is required");
    if (imageProcessing) return toast.error("Still processing the image, please wait a moment.");
    try {
      if (productModal.id) await CatalogProductsService.update(productModal.id, productModal, productImageFile);
      else await CatalogProductsService.create(productModal, productImageFile);
      toast.success("Product saved");
      setProductModal(null); setProductImageFile(null); loadAll();
    } catch (e) { toast.error(e.message); }
  };
  const removeProduct = async (p) => {
    if (await confirm(`Delete product "${p.name}"?`)) {
      await CatalogProductsService.remove(p.id); toast.success("Product deleted"); loadAll();
    }
  };

  if (!settings) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="text-brand-500" size={22} />
            <span className="font-semibold">Vande Bharat Group — Catalog Admin</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" target="_blank" className="text-sm text-slate-300 hover:text-white inline-flex items-center gap-1"><ExternalLink size={14} /> View Site</Link>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-wrap gap-2 mb-6">
          {TABS.map((t) => (
            <button key={t} className={`btn-secondary ${tab === t ? "ring-2 ring-brand-500" : ""}`} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>

        {tab === "Site Content" && (
          <div className="card max-w-2xl">
            <h2 className="font-semibold text-slate-800 mb-4">Landing Page Content</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="col-span-2"><label className="label">Shop Name</label><input className="input" value={settings.shopName} onChange={(e) => setSettings({ ...settings, shopName: e.target.value })} /></div>
              <div className="col-span-2"><label className="label">Tagline</label><input className="input" value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} /></div>
              <div className="col-span-2">
                <label className="label">Site Logo (navbar &amp; footer)</label>
                {settings.logoPath && (
                  <div className="flex items-center gap-3 mb-2">
                    <img src={settings.logoPath} alt="" className="h-12 w-12 rounded-lg object-contain border border-slate-200" />
                    <button type="button" className="btn-danger" onClick={removeLogo}><Trash2 size={14} /> Remove</button>
                  </div>
                )}
                <input type="file" accept="image/*" className="input" onChange={(e) => handleImageSelect(e.target.files[0], setLogoFile)} />
              </div>
              <div className="col-span-2"><label className="label">Hero Heading</label><input className="input" value={settings.heroHeading} onChange={(e) => setSettings({ ...settings, heroHeading: e.target.value })} /></div>
              <div className="col-span-2"><label className="label">Hero Subheading</label><input className="input" value={settings.heroSubheading} onChange={(e) => setSettings({ ...settings, heroSubheading: e.target.value })} /></div>
              <div className="col-span-2">
                <label className="label">Hero Background Image</label>
                {settings.heroImagePath && (
                  <div className="flex items-center gap-3 mb-2">
                    <img src={settings.heroImagePath} alt="" className="h-20 rounded-lg object-cover" />
                    <button type="button" className="btn-danger" onClick={removeHeroImage}><Trash2 size={14} /> Remove</button>
                  </div>
                )}
                <input type="file" accept="image/*" className="input" onChange={(e) => handleImageSelect(e.target.files[0], setHeroFile)} />
              </div>
              <div className="col-span-2"><label className="label">About Text</label><textarea className="input" rows={3} value={settings.aboutText} onChange={(e) => setSettings({ ...settings, aboutText: e.target.value })} /></div>
              <div><label className="label">Phone</label><input className="input" value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} /></div>
              <div><label className="label">WhatsApp Number (with country code)</label><input className="input" value={settings.whatsapp} onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })} /></div>
              <div><label className="label">Contact Email</label><input className="input" value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} /></div>
              <div><label className="label">Address</label><input className="input" value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} /></div>
            </div>
            <button className="btn-primary mt-4" onClick={saveSettings} disabled={imageProcessing}>
              {imageProcessing ? "Processing image…" : "Save Content"}
            </button>
          </div>
        )}

        {tab === "Sections" && (
          <div>
            <div className="flex justify-end mb-3"><button className="btn-primary" onClick={() => setSectionModal({ title: "", subtitle: "", sortOrder: sections.length, visible: true })}><Plus size={16} />New Section</button></div>
            <div className="card overflow-x-auto">
              {sections.length === 0 ? <Empty text="No sections yet. Create one to start grouping products." /> : (
                <table className="data-table">
                  <thead><tr><th>Title</th><th>Subtitle</th><th>Order</th><th>Visible</th><th></th></tr></thead>
                  <tbody>
                    {sections.map((s) => (
                      <tr key={s.id}>
                        <td className="font-medium">{s.title}</td>
                        <td className="text-slate-500">{s.subtitle}</td>
                        <td>{s.sortOrder}</td>
                        <td>{s.visible ? <Badge text="Visible" color="green" /> : <Badge text="Hidden" color="slate" />}</td>
                        <td className="text-right">
                          <button className="text-slate-400 hover:text-brand-600 mr-2" onClick={() => setSectionModal(s)}><Pencil size={15} /></button>
                          <button className="text-slate-400 hover:text-red-600" onClick={() => removeSection(s)}><Trash2 size={15} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {tab === "Products" && (
          <div>
            <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <label className="label mb-0">Filter by section</label>
                  <select className="input w-auto" value={productSectionFilter} onChange={(e) => setProductSectionFilter(e.target.value)}>
                    <option value="all">All Sections ({products.length})</option>
                    <option value="none">No Section ({products.filter((p) => !p.sectionId).length})</option>
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>{s.title} ({products.filter((p) => p.sectionId === s.id).length})</option>
                    ))}
                  </select>
                </div>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text" className="input w-auto pl-8" placeholder="Search products..."
                    value={productSearch} onChange={(e) => setProductSearch(e.target.value)}
                  />
                </div>
              </div>
              <button className="btn-primary" onClick={() => { setProductModal({ sectionId: sections[0]?.id || "", name: "", description: "", price: "", inStock: true, visible: true, sortOrder: products.length, tag: "", onSale: false, salePrice: "" }); setProductImageFile(null); }}><Plus size={16} />New Product</button>
            </div>
            <div className="card overflow-x-auto">
              {(() => {
                const query = productSearch.trim().toLowerCase();
                const filteredProducts = products.filter((p) => {
                  if (productSectionFilter === "all") { /* no section filter */ }
                  else if (productSectionFilter === "none") { if (p.sectionId) return false; }
                  else if (p.sectionId !== productSectionFilter) return false;
                  if (query && !p.name.toLowerCase().includes(query)) return false;
                  return true;
                });
                if (filteredProducts.length === 0) return <Empty text="No products match this filter." />;
                return (
                <table className="data-table">
                  <thead><tr><th>Image</th><th>Name</th><th>Section</th><th>Price</th><th>Stock</th><th>Shown on Site</th><th></th></tr></thead>
                  <tbody>
                    {filteredProducts.map((p) => (
                      <tr key={p.id}>
                        <td>{p.imagePath ? <img src={p.imagePath} className="w-10 h-10 rounded object-cover" /> : <div className="w-10 h-10 rounded bg-slate-100" />}</td>
                        <td className="font-medium">
                          {p.name}
                          {p.tag && <span className="ml-2 inline-block badge bg-indigo-50 text-indigo-700">{p.tag}</span>}
                        </td>
                        <td className="text-slate-500">{sections.find((s) => s.id === p.sectionId)?.title || "—"}</td>
                        <td>
                          {p.onSale && p.salePrice != null && p.price != null && p.salePrice < p.price ? (
                            <span className="flex items-center gap-1.5">
                              <span className="line-through text-slate-400 text-xs">{money(p.price)}</span>
                              <span className="font-semibold text-red-600">{money(p.salePrice)}</span>
                            </span>
                          ) : p.price != null ? money(p.price) : "—"}
                        </td>
                        <td>{p.inStock ? <Badge text="In Stock" color="green" /> : <Badge text="Out of Stock" color="red" />}</td>
                        <td>{p.visible ? <Badge text="Visible" color="green" /> : <Badge text="Hidden" color="slate" />}</td>
                        <td className="text-right">
                          <button className="text-slate-400 hover:text-brand-600 mr-2" onClick={() => { setProductModal(p); setProductImageFile(null); }}><Pencil size={15} /></button>
                          <button className="text-slate-400 hover:text-red-600" onClick={() => removeProduct(p)}><Trash2 size={15} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {sectionModal && (
        <Modal
          title={sectionModal.id ? "Edit Section" : "New Section"}
          onClose={() => setSectionModal(null)}
          footer={<button className="btn-primary w-full justify-center" onClick={saveSection}>Save</button>}
        >
          <label className="label">Title</label>
          <input className="input mb-3" value={sectionModal.title} onChange={(e) => setSectionModal({ ...sectionModal, title: e.target.value })} autoFocus />
          <label className="label">Subtitle</label>
          <input className="input mb-3" value={sectionModal.subtitle || ""} onChange={(e) => setSectionModal({ ...sectionModal, subtitle: e.target.value })} />
          <label className="label">Sort Order</label>
          <input type="number" className="input mb-3" value={sectionModal.sortOrder} onChange={(e) => setSectionModal({ ...sectionModal, sortOrder: +e.target.value })} />
          <label className="flex items-center gap-2 text-sm text-slate-600 mb-4">
            <input type="checkbox" checked={sectionModal.visible} onChange={(e) => setSectionModal({ ...sectionModal, visible: e.target.checked })} />
            Visible on landing page
          </label>
        </Modal>
      )}

      {productModal && (
        <Modal
          title={productModal.id ? "Edit Product" : "New Product"}
          onClose={() => { setProductModal(null); setProductImageFile(null); }}
          wide
          footer={
            <button className="btn-primary w-full justify-center" onClick={saveProduct} disabled={imageProcessing}>
              {imageProcessing ? "Processing image…" : "Save Product"}
            </button>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="col-span-2"><label className="label">Name</label><input className="input" value={productModal.name} onChange={(e) => setProductModal({ ...productModal, name: e.target.value })} autoFocus /></div>
            <div className="col-span-2"><label className="label">Description</label><textarea className="input" rows={2} value={productModal.description || ""} onChange={(e) => setProductModal({ ...productModal, description: e.target.value })} /></div>
            <div>
              <label className="label">Section</label>
              <select className="input" value={productModal.sectionId || ""} onChange={(e) => setProductModal({ ...productModal, sectionId: e.target.value })}>
                <option value="">No section</option>
                {sections.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </div>
            <div><label className="label">Price (₹)</label><input type="number" className="input" value={productModal.price ?? ""} onChange={(e) => setProductModal({ ...productModal, price: e.target.value })} /></div>
            <div>
              <label className="label">Badge Tag (optional)</label>
              <select className="input" value={productModal.tag || ""} onChange={(e) => setProductModal({ ...productModal, tag: e.target.value })}>
                <option value="">No tag</option>
                <option value="New">New</option>
                <option value="Best Seller">Best Seller</option>
                <option value="Hot">Hot</option>
                <option value="Limited Stock">Limited Stock</option>
                <option value="Trending">Trending</option>
                <option value="Exclusive">Exclusive</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600 col-span-2">
              <input type="checkbox" checked={productModal.onSale || false} onChange={(e) => setProductModal({ ...productModal, onSale: e.target.checked })} />
              On sale (show a discounted price)
            </label>
            {productModal.onSale && (
              <div className="col-span-2 grid grid-cols-2 gap-3 items-end">
                <div><label className="label">Sale Price (₹)</label><input type="number" className="input" value={productModal.salePrice ?? ""} onChange={(e) => setProductModal({ ...productModal, salePrice: e.target.value })} /></div>
                <p className="text-sm pb-2">
                  {productModal.price && productModal.salePrice && Number(productModal.salePrice) < Number(productModal.price)
                    ? <span className="text-emerald-600 font-semibold">{Math.round((1 - Number(productModal.salePrice) / Number(productModal.price)) * 100)}% off the regular price</span>
                    : <span className="text-slate-400">Enter a sale price lower than the regular price</span>}
                </p>
              </div>
            )}
            <div className="col-span-2">
              <label className="label">Product Image</label>
              {productModal.imagePath && (
                <div className="flex items-center gap-3 mb-2">
                  <img src={productModal.imagePath} alt="" className="h-20 rounded-lg object-cover" />
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => { setProductModal({ ...productModal, imagePath: null, removeImage: true }); setProductImageFile(null); }}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              )}
              <input
                key={productModal.id || "new"}
                type="file" accept="image/*" className="input"
                onChange={(e) => { handleImageSelect(e.target.files[0], setProductImageFile); setProductModal({ ...productModal, removeImage: false }); }}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600 col-span-2">
              <input type="checkbox" checked={productModal.inStock} onChange={(e) => setProductModal({ ...productModal, inStock: e.target.checked })} />
              In stock / available
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-600 col-span-2">
              <input type="checkbox" checked={productModal.visible} onChange={(e) => setProductModal({ ...productModal, visible: e.target.checked })} />
              Show this product on the website
            </label>
          </div>
        </Modal>
      )}
    </div>
  );
}
