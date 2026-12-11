import { useEffect, useMemo, useState } from "react";
import { money } from "../api.js";
import { ReportsService } from "../services/reports.service.js";
import { PageHeader, StatCard, Empty, Pagination, usePagination, SearchInput, DatePresetBar, datePreset } from "../components/Common.jsx";

export default function GST() {
  const [data, setData] = useState(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");

  const load = (f = from, t = to) => {
    const qs = new URLSearchParams();
    if (f) qs.set("from", f);
    if (t) qs.set("to", t);
    ReportsService.getGst(qs).then(setData);
  };
  useEffect(() => { load(); }, []);

  const applyPreset = (key) => {
    const { from: f, to: t } = datePreset(key);
    setFrom(f); setTo(t); load(f, t);
  };
  const filteredHsn = useMemo(() => (data?.hsnWise || []).filter((h) => !q || h.hsn.toLowerCase().includes(q.toLowerCase())), [data, q]);
  const hsnPg = usePagination(filteredHsn);

  return (
    <div>
      <PageHeader title="GST & Tax Management" />
      <div className="card mb-5">
        <div className="flex flex-wrap gap-3 items-end mb-3">
          <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
          <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          <button className="btn-primary" onClick={() => load()}>Apply</button>
        </div>
        <DatePresetBar onPick={applyPreset} />
      </div>

      {!data ? <Empty text="Loading..." /> : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-5">
            <StatCard label="Taxable Value" value={money(data.totalTaxable)} />
            <StatCard label="Total GST Collected" value={money(data.totalGst)} color="blue" />
            <StatCard label="CGST" value={money(data.cgst)} />
            <StatCard label="SGST" value={money(data.sgst)} />
            <StatCard label="IGST" value={money(data.igst)} />
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold text-slate-600 mb-3">HSN-wise Tax Summary (GSTR-1 data summary)</h3>
            <SearchInput value={q} onChange={setQ} placeholder="Search HSN code..." />
            {filteredHsn.length === 0 ? <Empty text="No GST data found." /> : (
              <>
                <table className="data-table">
                  <thead><tr><th>HSN Code</th><th>Taxable Value</th><th>GST Collected</th></tr></thead>
                  <tbody>
                    {hsnPg.pageItems.map((h) => (
                      <tr key={h.hsn}><td>{h.hsn}</td><td>{money(h.taxableValue)}</td><td>{money(h.gst)}</td></tr>
                    ))}
                  </tbody>
                </table>
                <Pagination page={hsnPg.page} totalPages={hsnPg.totalPages} onChange={hsnPg.setPage} total={hsnPg.total} pageSize={10} start={hsnPg.start} />
              </>
            )}
            <p className="text-xs text-slate-400 mt-3">Demo summary only. No GSTR filing or government e-filing/e-way bill API integration is performed here.</p>
          </div>
        </>
      )}
    </div>
  );
}
