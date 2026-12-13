import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ChevronDown, Search } from "lucide-react";
import { INDIAN_STATES } from "../constants/indianStates.js";

const pad = (n) => String(n).padStart(2, "0");
const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const lastDayOfMonth = (y, m) => new Date(y, m, 0).getDate();

// Replaces a plain native <select> for the 35-entry state list - the OS's
// own dropdown list renders inconsistently across browsers (odd scrollbar,
// clips oddly over modals), so this styles the whole thing ourselves and
// adds a search box since the list is long. The panel renders through a
// portal into document.body with fixed positioning computed from the
// trigger button, so it's never clipped by a modal's overflow:hidden/auto,
// and flips above the trigger when there isn't room below.
export function StateSelect({ value, onChange, placeholder = "Select state" }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const panelRef = useRef(null);

  const computePos = () => {
    if (!btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom;
    const spaceAbove = r.top;
    const openUp = spaceBelow < 260 && spaceAbove > spaceBelow;
    setPos({
      left: r.left,
      width: r.width,
      ...(openUp
        ? { bottom: window.innerHeight - r.top + 4, maxHeight: Math.max(160, spaceAbove - 20) }
        : { top: r.bottom + 4, maxHeight: Math.max(160, spaceBelow - 20) }),
    });
  };

  useEffect(() => {
    if (!open) return;
    computePos();
    const onClick = (e) => {
      if (btnRef.current?.contains(e.target)) return;
      if (panelRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    window.addEventListener("scroll", computePos, true);
    window.addEventListener("resize", computePos);
    return () => {
      document.removeEventListener("mousedown", onClick);
      window.removeEventListener("scroll", computePos, true);
      window.removeEventListener("resize", computePos);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const filtered = INDIAN_STATES.filter((s) => s.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <button type="button" ref={btnRef} className="input flex items-center justify-between text-left" onClick={() => setOpen((o) => !o)}>
        <span className={value ? "" : "text-slate-400"}>{value || placeholder}</span>
        <ChevronDown size={15} className="text-slate-400 shrink-0" />
      </button>
      {open && pos && createPortal(
        <div
          ref={panelRef}
          style={{ position: "fixed", left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxHeight }}
          className="z-[100] bg-white border border-slate-200 rounded-lg shadow-lg overflow-y-auto"
        >
          <div className="p-2 sticky top-0 bg-white border-b border-slate-100">
            <input autoFocus className="input !py-1 text-sm" placeholder="Search state..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {value && (
            <div className="px-3 py-2 text-sm hover:bg-slate-50 cursor-pointer text-slate-400" onClick={() => { onChange(""); setOpen(false); setSearch(""); }}>Clear selection</div>
          )}
          {filtered.length === 0 && <div className="px-3 py-2 text-sm text-slate-400">No match</div>}
          {filtered.map((s) => (
            <div
              key={s}
              className={`px-3 py-2 text-sm hover:bg-slate-50 cursor-pointer ${s === value ? "bg-brand-50 text-brand-700" : ""}`}
              onClick={() => { onChange(s); setOpen(false); setSearch(""); }}
            >
              {s}
            </div>
          ))}
        </div>,
        document.body
      )}
    </>
  );
}

// Generic searchable dropdown for picking one item out of a (possibly long)
// list - same portal/positioning approach as StateSelect, but takes the
// option list and a search predicate from the caller instead of hardcoding states.
export function SearchableSelect({ value, options, getLabel, getSearchText, onChange, placeholder = "Select...", searchPlaceholder = "Search...", renderOption, extra, disabled, maxPanelHeight = 240 }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const panelRef = useRef(null);

  const computePos = () => {
    if (!btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom;
    const spaceAbove = r.top;
    const openUp = spaceBelow < 260 && spaceAbove > spaceBelow;
    setPos({
      left: r.left,
      width: r.width,
      ...(openUp
        ? { bottom: window.innerHeight - r.top + 4, maxHeight: Math.min(maxPanelHeight, Math.max(160, spaceAbove - 20)) }
        : { top: r.bottom + 4, maxHeight: Math.min(maxPanelHeight, Math.max(160, spaceBelow - 20)) }),
    });
  };

  useEffect(() => {
    if (!open) return;
    computePos();
    const onClick = (e) => {
      if (btnRef.current?.contains(e.target)) return;
      if (panelRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    window.addEventListener("scroll", computePos, true);
    window.addEventListener("resize", computePos);
    return () => {
      document.removeEventListener("mousedown", onClick);
      window.removeEventListener("scroll", computePos, true);
      window.removeEventListener("resize", computePos);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const selected = options.find((o) => o.id === value);
  const q = search.trim().toLowerCase();
  const filtered = q ? options.filter((o) => (getSearchText ? getSearchText(o) : getLabel(o)).toLowerCase().includes(q)) : options;

  return (
    <>
      <button
        type="button"
        ref={btnRef}
        disabled={disabled}
        className="input flex items-center justify-between text-left disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
        onClick={() => !disabled && setOpen((o) => !o)}
      >
        <span className={selected ? "" : "text-slate-400"}>{selected ? getLabel(selected) : placeholder}</span>
        <ChevronDown size={15} className="text-slate-400 shrink-0" />
      </button>
      {open && !disabled && pos && createPortal(
        <div
          ref={panelRef}
          style={{ position: "fixed", left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxHeight }}
          className="z-[100] bg-white border border-slate-200 rounded-lg shadow-lg overflow-y-auto"
        >
          <div className="p-2 sticky top-0 bg-white border-b border-slate-100">
            <input autoFocus className="input !py-1 text-sm" placeholder={searchPlaceholder} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {value && (
            <div className="px-3 py-2 text-sm hover:bg-slate-50 cursor-pointer text-slate-400" onClick={() => { onChange(""); setOpen(false); setSearch(""); }}>Clear selection</div>
          )}
          {filtered.length === 0 && <div className="px-3 py-2 text-sm text-slate-400">No match</div>}
          {filtered.map((o) => (
            <div
              key={o.id}
              className={`px-3 py-2 text-sm hover:bg-slate-50 cursor-pointer ${o.id === value ? "bg-brand-50 text-brand-700" : ""}`}
              onClick={() => { onChange(o.id); setOpen(false); setSearch(""); }}
            >
              {renderOption ? renderOption(o) : getLabel(o)}
            </div>
          ))}
          {extra}
        </div>,
        document.body
      )}
    </>
  );
}

export function datePreset(key) {
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth() + 1;
  if (key === "thisMonth") return { from: ymd(y, m, 1), to: ymd(y, m, lastDayOfMonth(y, m)) };
  if (key === "lastMonth") {
    const pm = m === 1 ? 12 : m - 1, py = m === 1 ? y - 1 : y;
    return { from: ymd(py, pm, 1), to: ymd(py, pm, lastDayOfMonth(py, pm)) };
  }
  if (key === "thisYear") return { from: ymd(y, 1, 1), to: ymd(y, 12, 31) };
  if (key === "lastYear") return { from: ymd(y - 1, 1, 1), to: ymd(y - 1, 12, 31) };
  return { from: "", to: "" };
}

export const DATE_PRESETS = [
  { key: "thisMonth", label: "This Month" },
  { key: "lastMonth", label: "Last Month" },
  { key: "thisYear", label: "This Year" },
  { key: "lastYear", label: "Last Year" },
  { key: "allTime", label: "All Time" },
];

export function DatePresetBar({ onPick, className = "" }) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {DATE_PRESETS.map((p) => (
        <button key={p.key} className="btn-secondary text-xs" onClick={() => onPick(p.key)}>{p.label}</button>
      ))}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search...", className = "" }) {
  return (
    <div className={`relative w-full sm:max-w-sm mb-4 ${className}`}>
      <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
      <input className="input pl-8" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function usePagination(items, pageSize = 10) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  useEffect(() => { if (page !== safePage) setPage(safePage); }, [safePage]);
  const start = (safePage - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);
  return { page: safePage, setPage, totalPages, pageItems, total: items.length, start };
}

export function Pagination({ page, totalPages, onChange, total, pageSize, start }) {
  if (total === 0) return null;
  const end = Math.min(start + pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 border-t border-slate-100 text-sm">
      <span className="text-slate-400 text-xs">Showing {start + 1}-{end} of {total}</span>
      <div className="flex items-center gap-2">
        <button className="btn-secondary px-2 py-1 disabled:opacity-40" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft size={15} />
        </button>
        <span className="text-slate-500 text-xs">Page {page} of {totalPages}</span>
        <button className="btn-secondary px-2 py-1 disabled:opacity-40" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

export function PageHeader({ title, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
      <h1 className="text-lg sm:text-xl font-semibold text-slate-800">{title}</h1>
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint, color = "slate" }) {
  const colors = {
    slate: "text-slate-800", green: "text-emerald-600", red: "text-red-600", blue: "text-brand-600", amber: "text-amber-600"
  };
  return (
    <div className="card">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={`text-xl sm:text-2xl font-semibold mt-1 ${colors[color]}`}>{value}</div>
      {hint && <div className="text-xs text-slate-400 mt-1">{hint}</div>}
    </div>
  );
}

export function Modal({ title, onClose, children, wide, footer }) {
  return (
    <div className="modal-overlay !p-2 sm:!p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal-box ${wide ? "max-w-3xl" : ""}`}>
        <div className="shrink-0 flex items-center justify-between px-4 sm:px-5 py-3 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 text-xl leading-none">&times;</button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-4 sm:p-5">{children}</div>
        {footer && <div className="shrink-0 border-t border-slate-100 p-4 sm:p-5">{footer}</div>}
      </div>
    </div>
  );
}

export function Badge({ text, color }) {
  const map = {
    green: "bg-emerald-50 text-emerald-700", red: "bg-red-50 text-red-700",
    amber: "bg-amber-50 text-amber-700", blue: "bg-blue-50 text-blue-700", slate: "bg-slate-100 text-slate-600"
  };
  return <span className={`badge ${map[color] || map.slate}`}>{text}</span>;
}

export function Empty({ text }) {
  return <div className="text-center py-10 text-slate-400 text-sm">{text}</div>;
}
