import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Boxes, Tags, ShoppingCart, ReceiptText, Users, Truck,
  Wrench, Wallet, Landmark, FileBarChart, Percent, Settings, Smartphone, FileText, TrendingUp,
  Menu, X, Globe, LogOut, StickyNote, PiggyBank
} from "lucide-react";
import { CatalogAuthService } from "../services/catalogAuth.service.js";
import { getCatalogToken } from "../catalogApi.js";

const ERP_BASE = "/erp";

const nav = [
  { to: ERP_BASE, label: "Dashboard", icon: LayoutDashboard },
  { to: `${ERP_BASE}/categories`, label: "Categories", icon: Tags },
  { to: `${ERP_BASE}/products`, label: "Products", icon: Boxes },
  { to: `${ERP_BASE}/purchases`, label: "Purchases", icon: Truck },
  { to: `${ERP_BASE}/pos`, label: "POS / Billing", icon: ShoppingCart },
  { to: `${ERP_BASE}/sales`, label: "Sales History", icon: ReceiptText },
  { to: `${ERP_BASE}/estimates`, label: "Estimates & Orders", icon: FileText },
  { to: `${ERP_BASE}/customers`, label: "Customers", icon: Users },
  { to: `${ERP_BASE}/suppliers`, label: "Suppliers", icon: Truck },
  { to: `${ERP_BASE}/repairs`, label: "Repairs", icon: Wrench },
  { to: `${ERP_BASE}/expenses`, label: "Expenses", icon: Wallet },
  { to: `${ERP_BASE}/investments`, label: "Investment", icon: PiggyBank },
  { to: `${ERP_BASE}/payments`, label: "Payments & Dues", icon: Landmark },
  { to: `${ERP_BASE}/gst`, label: "GST", icon: Percent },
  { to: `${ERP_BASE}/reports`, label: "Reports", icon: FileBarChart },
  { to: `${ERP_BASE}/notes`, label: "Notes", icon: StickyNote },
  { to: `${ERP_BASE}/comparison`, label: "Comparison", icon: TrendingUp },
  { to: `${ERP_BASE}/website`, label: "Website Management", icon: Globe }
];

export default function Layout() {
  const [open, setOpen] = useState(() => typeof window !== "undefined" ? window.innerWidth >= 768 : true);
  const navigate = useNavigate();
  const isCatalogAdmin = !!getCatalogToken();

  // The shell's <title> is the public storefront's SEO title by default -
  // override it while inside the internal ERP so the browser tab/history
  // don't show the shop's consumer-facing title for staff-only screens.
  useEffect(() => { document.title = "MobileShop ERP"; }, []);

  const logout = () => { CatalogAuthService.logout(); navigate("/admin/mandeep"); };

  return (
    <div className="flex h-screen overflow-hidden relative">
      {/* mobile overlay backdrop */}
      {open && (
        <div className="fixed inset-0 bg-black/30 z-30 md:hidden" onClick={() => setOpen(false)} />
      )}

      <aside
        className={`bg-slate-900 text-slate-200 flex flex-col shrink-0 transition-all duration-200 overflow-hidden
          fixed inset-y-0 left-0 z-40 h-screen
          ${open ? "w-60" : "w-0"}`}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-4 border-b border-slate-800 w-60">
          <div className="flex items-center gap-2">
            <Smartphone className="text-brand-500 shrink-0" size={22} />
            <span className="font-semibold text-white text-base leading-tight whitespace-nowrap">MobileShop <span className="text-brand-500">ERP</span></span>
          </div>
          <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white md:hidden">
            <X size={18} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto no-scrollbar py-2 w-60">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === ERP_BASE}
              onClick={() => { if (window.innerWidth < 768) setOpen(false); }}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 text-sm mx-2 rounded-lg mb-0.5 whitespace-nowrap ${
                  isActive ? "bg-brand-600 text-white" : "text-slate-300 hover:bg-slate-800"
                }`
              }
            >
              <Icon size={17} className="shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-stretch border-t border-slate-800 w-60">
          <NavLink
            to={`${ERP_BASE}/settings`}
            onClick={() => { if (window.innerWidth < 768) setOpen(false); }}
            title="Settings"
            className={({ isActive }) =>
              `flex items-center justify-center py-3 text-slate-400 hover:text-white ${isActive ? "text-white bg-slate-800" : ""} ${isCatalogAdmin ? "flex-1 border-r border-slate-800" : "w-full"}`
            }
          >
            <Settings size={17} className="shrink-0" />
          </NavLink>
          {isCatalogAdmin && (
            <button
              onClick={logout}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm text-red-400 hover:text-red-300 whitespace-nowrap"
            >
              <LogOut size={17} className="shrink-0" /> Logout
            </button>
          )}
        </div>
      </aside>

      <main className={`flex-1 min-w-0 h-screen overflow-y-auto no-scrollbar transition-all duration-200 ${open ? "md:ml-60" : "md:ml-0"}`}>
        <div className="flex items-center gap-3 px-4 sm:px-6 py-3 border-b border-slate-200 bg-white sticky top-0 z-20">
          <button onClick={() => setOpen((o) => !o)} className="text-slate-500 hover:text-slate-800" title={open ? "Collapse sidebar" : "Expand sidebar"}>
            <Menu size={20} />
          </button>
          <span className="text-sm font-medium text-slate-500">MobileShop ERP</span>
        </div>
        <div className="max-w-7xl mx-auto p-3 sm:p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
