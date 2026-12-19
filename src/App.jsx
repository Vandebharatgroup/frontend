import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Landing from "./pages/public/Landing.jsx";

// Everything below is only needed behind a login (the ERP dashboard and the
// catalog admin screens), so it's code-split out of the public storefront
// bundle instead of shipping on every visit to "/".
const Layout = lazy(() => import("./components/Layout.jsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const Categories = lazy(() => import("./pages/Categories.jsx"));
const Products = lazy(() => import("./pages/Products.jsx"));
const Purchases = lazy(() => import("./pages/Purchases.jsx"));
const POS = lazy(() => import("./pages/POS.jsx"));
const Sales = lazy(() => import("./pages/Sales.jsx"));
const Estimates = lazy(() => import("./pages/Estimates.jsx"));
const Comparison = lazy(() => import("./pages/Comparison.jsx"));
const Customers = lazy(() => import("./pages/Customers.jsx"));
const Suppliers = lazy(() => import("./pages/Suppliers.jsx"));
const Repairs = lazy(() => import("./pages/Repairs.jsx"));
const Expenses = lazy(() => import("./pages/Expenses.jsx"));
const Investments = lazy(() => import("./pages/Investments.jsx"));
const Payments = lazy(() => import("./pages/Payments.jsx"));
const GST = lazy(() => import("./pages/GST.jsx"));
const Reports = lazy(() => import("./pages/Reports.jsx"));
const Notes = lazy(() => import("./pages/Notes.jsx"));
const SettingsPage = lazy(() => import("./pages/Settings.jsx"));
const CatalogAdminLogin = lazy(() => import("./pages/public/CatalogAdminLogin.jsx"));
const CatalogAdmin = lazy(() => import("./pages/public/CatalogAdmin.jsx"));
const RequireCatalogAuth = lazy(() => import("./pages/public/RequireCatalogAuth.jsx"));

export default function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/admin/mandeep" element={<CatalogAdminLogin />} />
        <Route path="/admin" element={<RequireCatalogAuth><CatalogAdmin /></RequireCatalogAuth>} />

        <Route path="/erp" element={<RequireCatalogAuth><Layout /></RequireCatalogAuth>}>
          <Route index element={<Dashboard />} />
          <Route path="categories" element={<Categories />} />
          <Route path="products" element={<Products />} />
          <Route path="purchases" element={<Purchases />} />
          <Route path="pos" element={<POS />} />
          <Route path="sales" element={<Sales />} />
          <Route path="estimates" element={<Estimates />} />
          <Route path="comparison" element={<Comparison />} />
          <Route path="customers" element={<Customers />} />
          <Route path="suppliers" element={<Suppliers />} />
          <Route path="repairs" element={<Repairs />} />
          <Route path="expenses" element={<Expenses />} />
          <Route path="investments" element={<Investments />} />
          <Route path="payments" element={<Payments />} />
          <Route path="gst" element={<GST />} />
          <Route path="reports" element={<Reports />} />
          <Route path="notes" element={<Notes />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="website" element={<RequireCatalogAuth><CatalogAdmin /></RequireCatalogAuth>} />
        </Route>
      </Routes>
    </Suspense>
  );
}
