import { useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { CatalogAuthService } from "../../services/catalogAuth.service.js";
import { getCatalogToken } from "../../catalogApi.js";
import { Smartphone, Lock } from "lucide-react";

export default function CatalogAdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  if (getCatalogToken()) return <Navigate to="/erp/website" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      await CatalogAuthService.login(email, password);
      navigate(location.state?.from || "/erp/website");
    } catch (e) { setErr(e.message); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-6">
          <Smartphone className="text-brand-600" size={26} />
          <span className="font-bold text-slate-800 text-lg">Vande Bharat Group</span>
        </div>
        <h1 className="text-center text-sm font-semibold text-slate-500 mb-5 flex items-center justify-center gap-1.5">
          <Lock size={14} /> Catalog Admin Login
        </h1>
        {err && <div className="bg-red-50 text-red-600 text-sm p-2 rounded mb-3">{err}</div>}
        <label className="label">Email</label>
        <input type="email" required className="input mb-3" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        <label className="label">Password</label>
        <input type="password" required className="input mb-5" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn-primary w-full justify-center" disabled={loading}>{loading ? "Signing in..." : "Sign In"}</button>
      </form>
    </div>
  );
}
