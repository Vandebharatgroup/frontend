import { useEffect, useState } from "react";
import { SettingsService } from "../services/settings.service.js";
import { PageHeader } from "../components/Common.jsx";

export default function SettingsPage() {
  const [s, setS] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => { SettingsService.get().then(setS); }, []);
  if (!s) return null;

  const save = async () => { await SettingsService.update(s); setSaved(true); setTimeout(() => setSaved(false), 1500); };

  return (
    <div>
      <PageHeader title="Business Settings" />
      <div className="card max-w-xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="col-span-2"><label className="label">Business Name</label><input className="input" value={s.businessName} onChange={(e) => setS({ ...s, businessName: e.target.value })} /></div>
          <div className="col-span-2"><label className="label">Address</label><input className="input" value={s.address} onChange={(e) => setS({ ...s, address: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={s.phone} onChange={(e) => setS({ ...s, phone: e.target.value })} /></div>
          <div><label className="label">Email</label><input className="input" value={s.email} onChange={(e) => setS({ ...s, email: e.target.value })} /></div>
          <div><label className="label">GSTIN</label><input className="input" value={s.gstin} onChange={(e) => setS({ ...s, gstin: e.target.value })} /></div>
          <div><label className="label">Invoice Prefix</label><input className="input" value={s.invoicePrefix} onChange={(e) => setS({ ...s, invoicePrefix: e.target.value })} /></div>
          <div><label className="label">Currency</label><input className="input" value={s.currency} disabled /></div>
          <div><label className="label">Timezone</label><input className="input" value={s.timezone} disabled /></div>
        </div>
        <button className="btn-primary mt-4" onClick={save}>Save Settings</button>
        {saved && <span className="text-emerald-600 text-sm ml-3">Saved!</span>}
      </div>
    </div>
  );
}
