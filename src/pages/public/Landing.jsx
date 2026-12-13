import { useEffect, useMemo, useRef, useState } from "react";
import { money } from "../../api.js";
import { CatalogBootstrapService } from "../../services/catalogBootstrap.service.js";
import {
  Phone, MessageCircle, MapPin, Smartphone, ShieldCheck, BadgeCheck,
  Truck, Wallet, Headphones, Star, Mail, Camera, Music2, Image as ImageIcon,
  Settings as SettingsIcon, Gamepad2, Globe, Menu, X, ChevronDown, Layers,
  ChevronLeft, ChevronRight, ArrowUp, Sparkles, Award, Zap,
  RefreshCw, ShoppingBag, Wrench,
} from "lucide-react";

// Reveals an element with a one-shot CSS animation once it scrolls into view,
// instead of everything popping in at once on page load (looks less templated).
function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); io.disconnect(); } },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, visible];
}

function waLink(whatsapp, text) {
  const digits = (whatsapp || "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// Derived from price/salePrice at display time (not stored) so it can never
// drift out of sync with either one. Returns null when there's no real discount.
function discountPercent(price, salePrice) {
  if (price == null || salePrice == null || price <= 0 || salePrice >= price) return null;
  return Math.round((1 - salePrice / price) * 100);
}

// Approximates a loaded CategorySection's height before real data arrives,
// so the page doesn't jump (CLS) once the bootstrap request resolves.
function CatalogSkeleton() {
  return (
    <section className="relative w-full bg-slate-50 py-14 sm:py-20" aria-hidden="true">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="mb-8 flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl bg-slate-200 animate-pulse shrink-0" />
          <div className="space-y-2">
            <div className="h-3 w-20 rounded-full bg-slate-200 animate-pulse" />
            <div className="h-6 w-40 rounded bg-slate-200 animate-pulse" />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-slate-200 overflow-hidden">
              <div className="aspect-square bg-slate-200 animate-pulse" />
              <div className="p-3.5 space-y-2">
                <div className="h-3 w-5/6 rounded bg-slate-200 animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-slate-200 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Eyebrow({ children, tone = "light" }) {
  return (
    <span className={`inline-flex items-center gap-2 text-xs font-semibold tracking-wide uppercase px-3 py-1.5 rounded-full
      ${tone === "light" ? "bg-brand-50 text-brand-700" : "bg-white/10 text-brand-100 backdrop-blur"}`}>
      {children}
    </span>
  );
}

function ProductCard({ p, settings, big, theme }) {
  const msg = `Hi ${settings.shopName}, I'm interested in "${p.name}". Is it available?`;
  // Neutral backdrop, not a themed gradient: real uploaded product photos carry
  // their own (usually white) background, which clashes against a colored one.
  const imgBg = "bg-slate-50";
  const priceColor = theme ? theme.accent : "text-brand-700";
  const pct = p.onSale ? discountPercent(p.price, p.salePrice) : null;
  return (
    <div className="group relative h-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1.5">
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition duration-300 pointer-events-none"
        style={{ boxShadow: "inset 0 0 0 1.5px rgba(37,99,235,0.35)" }} />

      <div className={`relative ${imgBg} flex items-center justify-center overflow-hidden ${big ? "aspect-[4/3]" : "aspect-square"}`}>
        {!p.inStock && (
          <span className="absolute top-3 -left-9 w-36 rotate-[-40deg] bg-slate-800 text-white text-[9px] font-bold uppercase tracking-wider text-center py-1 shadow-md">
            Out of Stock
          </span>
        )}
        {(pct != null || p.tag) && (
          <div className="absolute top-2 right-2 z-10 flex flex-col items-end gap-1">
            {pct != null && (
              <span className="bg-red-500 text-white text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full shadow">{pct}% OFF</span>
            )}
            {p.tag && (
              <span className="bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full shadow">{p.tag}</span>
            )}
          </div>
        )}
        {p.imagePath ? (
          <img
            src={p.imagePath} alt={p.name} width={big ? 400 : 300} height={big ? 300 : 300}
            loading="lazy" decoding="async"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <Smartphone size={big ? 56 : 40} className="text-slate-300" />
        )}

        {p.price != null && (
          <span className={`absolute bottom-2 left-2 bg-white font-bold text-sm px-3 py-1 rounded-full shadow-lg border border-slate-100 flex items-center gap-1.5 ${priceColor}`}>
            {pct != null ? (
              <>
                <span className="line-through text-slate-500 font-medium text-xs">{money(p.price)}</span>
                <span>{money(p.salePrice)}</span>
              </>
            ) : (
              money(p.price)
            )}
          </span>
        )}
      </div>

      <div className={`flex flex-col flex-1 border-t border-slate-100 ${big ? "p-5 pt-6" : "p-3.5 pt-5"}`}>
        <div className="flex items-start justify-between gap-2">
          <h3 className={`font-semibold text-slate-800 leading-snug line-clamp-2 ${big ? "text-base" : "text-sm"}`}>{p.name}</h3>
          <BadgeCheck size={15} className={`shrink-0 mt-0.5 ${priceColor}`} />
        </div>
        {p.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.description}</p>}

        <div className="flex items-center gap-1.5 mt-2.5">
          <span className={`w-1.5 h-1.5 rounded-full ${p.inStock ? "bg-emerald-500" : "bg-slate-300"}`} />
          <span className={`text-[11px] font-medium ${p.inStock ? "text-emerald-600" : "text-slate-500"}`}>
            {p.inStock ? "In Stock" : "Currently Unavailable"}
          </span>
        </div>

        <a
          href={waLink(settings.whatsapp, msg)}
          target="_blank" rel="noopener noreferrer"
          className="mt-auto pt-3 inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold py-2.5 rounded-lg transition"
        >
          <MessageCircle size={14} /> Enquire on WhatsApp
        </a>
      </div>
    </div>
  );
}

// Finite, literal class maps (not built from template strings) so Tailwind's
// static scanner keeps these classes in the production build.
const GRID_CLASSES = {
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
  5: "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5",
};
const CARD_WIDTH_CLASSES = {
  3: "w-[85%] sm:w-[46%] lg:w-[31.5%]",
  4: "w-[75%] sm:w-[36%] lg:w-[23.5%]",
  5: "w-[65%] sm:w-[29%] lg:w-[18.5%]",
};
// Wider cards than a plain 4-up row, for the perView=4 section that's called
// out to use the large card styling (see BIG_CARD_OVERRIDE_INDEX).
const BIG_CARD_WIDTH_CLASSES = "w-[80%] sm:w-[41%] lg:w-[26%]";

function ProductRow({ items, settings, perView = 4, theme, autoSlide = false, big = false }) {
  const scrollerRef = useRef(null);
  const [rowRef, visible] = useReveal();
  const pausedRef = useRef(false);

  if (items.length <= perView) {
    return (
      <div ref={rowRef} className={`grid gap-4 sm:gap-5 ${GRID_CLASSES[perView]}`}>
        {items.map((p, i) => (
          <div key={p.id} className={`h-full ${visible ? "card-slide-in" : "opacity-0"}`} style={{ animationDelay: `${i * 0.07}s` }}>
            <ProductCard p={p} settings={settings} big={big || perView === 3} theme={theme} />
          </div>
        ))}
      </div>
    );
  }

  const scrollByPage = (dir) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.85, 640), behavior: "smooth" });
  };

  useEffect(() => {
    if (!autoSlide) return;
    const id = setInterval(() => {
      const el = scrollerRef.current;
      if (!el || pausedRef.current) return;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      if (atEnd) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollBy({ left: Math.min(el.clientWidth * 0.85, 640), behavior: "smooth" });
    }, 6000);
    return () => clearInterval(id);
  }, [autoSlide]);

  return (
    <div
      ref={rowRef}
      className="relative"
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseLeave={() => { pausedRef.current = false; }}
    >
      <button
        type="button" aria-label="Scroll left" onClick={() => scrollByPage(-1)}
        className="carousel-arrow -left-2 sm:-left-4"
      >
        <ChevronLeft size={18} />
      </button>

      <div ref={scrollerRef} className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory px-1 pb-2">
        {items.map((p, i) => (
          <div
            key={p.id}
            className={`shrink-0 snap-start ${big ? BIG_CARD_WIDTH_CLASSES : CARD_WIDTH_CLASSES[perView]} ${visible ? "card-slide-in" : "opacity-0"}`}
            style={{ animationDelay: `${Math.min(i, 10) * 0.07}s` }}
          >
            <ProductCard p={p} settings={settings} big={big || perView === 3} theme={theme} />
          </div>
        ))}
      </div>

      <button
        type="button" aria-label="Scroll right" onClick={() => scrollByPage(1)}
        className="carousel-arrow -right-2 sm:-right-4"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

// A completely different layout from the card grid/carousel: one large featured
// product on the left, the rest of the category as a compact scrollable list on
// the right — used to give alternating sections their own structural identity,
// not just a different color.
function ProductSpotlight({ items, settings, theme }) {
  const [ref, visible] = useReveal();
  const capped = useMemo(() => items.slice(0, 10), [items]);
  const [activeIdx, setActiveIdx] = useState(0);
  const pausedRef = useRef(false);

  useEffect(() => { setActiveIdx(0); }, [capped]);

  useEffect(() => {
    if (capped.length <= 1) return;
    const id = setInterval(() => {
      if (!pausedRef.current) setActiveIdx((i) => (i + 1) % capped.length);
    }, 4000);
    return () => clearInterval(id);
  }, [capped.length]);

  if (capped.length === 0) return null;
  const featured = capped[activeIdx];
  const rest = capped.filter((_, i) => i !== activeIdx);

  return (
    <div
      ref={ref}
      className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6 items-stretch"
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseLeave={() => { pausedRef.current = false; }}
    >
      <div key={featured.id} className={visible ? "card-slide-in" : "opacity-0"}>
        <ProductCard p={featured} settings={settings} big theme={theme} />
      </div>

      {rest.length > 0 && (
        <div className="no-scrollbar bg-white/70 backdrop-blur-sm border border-white rounded-2xl shadow-sm p-2 sm:p-3 max-h-[28rem] overflow-y-auto">
          {rest.map((p, i) => {
            const msg = `Hi ${settings.shopName}, I'm interested in "${p.name}". Is it available?`;
            return (
              <div
                key={p.id}
                onClick={() => setActiveIdx(capped.findIndex((x) => x.id === p.id))}
                className={`group flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition cursor-pointer ${visible ? "card-slide-in" : "opacity-0"}`}
                style={{ animationDelay: `${Math.min(i, 10) * 0.07 + 0.1}s` }}
              >
                <div className={`relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl overflow-hidden bg-slate-50 flex items-center justify-center`}>
                  {p.imagePath ? (
                    <img
                      src={p.imagePath} alt={p.name} width={80} height={80}
                      loading="lazy" decoding="async"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                    />
                  ) : (
                    <Smartphone size={26} className="text-slate-300" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-800 text-sm leading-snug truncate">{p.name}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    {p.price != null && (() => {
                      const pct = p.onSale ? discountPercent(p.price, p.salePrice) : null;
                      return pct != null ? (
                        <span className="flex items-center gap-1.5">
                          <span className="line-through text-slate-500 text-xs">{money(p.price)}</span>
                          <span className={`font-bold text-sm ${theme.accent}`}>{money(p.salePrice)}</span>
                        </span>
                      ) : (
                        <span className={`font-bold text-sm ${theme.accent}`}>{money(p.price)}</span>
                      );
                    })()}
                    {p.tag && <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-indigo-600 text-white">{p.tag}</span>}
                    <span className={`text-[11px] font-medium ${p.inStock ? "text-emerald-600" : "text-slate-500"}`}>
                      {p.inStock ? "In Stock" : "Unavailable"}
                    </span>
                  </div>
                </div>

                <a
                  href={waLink(settings.whatsapp, msg)}
                  target="_blank" rel="noopener noreferrer"
                  aria-label={`Enquire about ${p.name} on WhatsApp`}
                  className="shrink-0 w-9 h-9 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center transition hover:scale-110 shadow-sm"
                >
                  <MessageCircle size={16} />
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// A third distinct layout: one large "poster" tile (image-forward, text overlaid
// on a gradient scrim) plus several smaller poster tiles packed around it in a
// mosaic grid — unlike the clean white ProductCard used elsewhere.
function BentoTile({ p, settings, theme, large }) {
  const msg = `Hi ${settings.shopName}, I'm interested in "${p.name}". Is it available?`;
  const pct = p.onSale ? discountPercent(p.price, p.salePrice) : null;
  return (
    <div className="group relative h-full min-h-[9rem] rounded-2xl overflow-hidden shadow-sm bg-white border border-slate-200 flex flex-col transition-all duration-300 hover:-translate-y-1">
      <div className="relative flex-1 bg-slate-50 overflow-hidden">
        {!p.inStock && (
          <span className="absolute top-2 left-2 z-10 bg-slate-900/85 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-full">
            Out of Stock
          </span>
        )}
        {(pct != null || p.tag) && (
          <div className="absolute top-2 right-2 z-10 flex flex-col items-end gap-1">
            {pct != null && (
              <span className="bg-red-500 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-full">{pct}% OFF</span>
            )}
            {p.tag && (
              <span className="bg-indigo-600 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-full">{p.tag}</span>
            )}
          </div>
        )}
        {p.imagePath ? (
          <img
            src={p.imagePath} alt={p.name} width={large ? 300 : 150} height={large ? 300 : 150}
            loading="lazy" decoding="async"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <Smartphone size={large ? 48 : 28} className="absolute inset-0 m-auto text-slate-300" />
        )}
        {p.price != null && (
          <span className={`absolute bottom-2 left-2 bg-white font-bold rounded-full shadow border border-slate-100 flex items-center gap-1 ${theme.accent} ${large ? "text-sm px-3 py-1" : "text-xs px-2 py-0.5"}`}>
            {pct != null ? (
              <>
                <span className="line-through text-slate-500 font-medium">{money(p.price)}</span>
                <span>{money(p.salePrice)}</span>
              </>
            ) : (
              money(p.price)
            )}
          </span>
        )}
      </div>

      <div className={`flex items-center justify-between gap-2 border-t border-slate-100 ${large ? "p-3" : "p-2"}`}>
        <h3 className={`font-semibold text-slate-800 leading-snug line-clamp-1 min-w-0 ${large ? "text-sm" : "text-xs"}`}>{p.name}</h3>
        <a
          href={waLink(settings.whatsapp, msg)}
          target="_blank" rel="noopener noreferrer"
          aria-label={`Enquire about ${p.name} on WhatsApp`}
          className={`shrink-0 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center transition hover:scale-110 shadow-sm ${large ? "w-8 h-8" : "w-6 h-6"}`}
        >
          <MessageCircle size={large ? 15 : 12} />
        </a>
      </div>
    </div>
  );
}

function BentoGrid({ items, settings, theme }) {
  const [ref, visible] = useReveal();
  const capped = useMemo(() => items.slice(0, 10), [items]);
  const pages = useMemo(() => {
    const out = [];
    for (let i = 0; i < capped.length; i += 5) out.push(capped.slice(i, i + 5));
    return out;
  }, [capped]);
  const [pageIdx, setPageIdx] = useState(0);
  useEffect(() => { setPageIdx(0); }, [capped]);

  if (pages.length === 0) return null;
  const tiles = pages[Math.min(pageIdx, pages.length - 1)];
  const hasPages = pages.length > 1;

  return (
    <div ref={ref}>
      {/* Keyed on pageIdx so swapping pages remounts the tiles and replays the
          slide-in animation, same as switching pages anywhere else on the site. */}
      <div
        key={pageIdx}
        className="grid grid-cols-2 sm:grid-cols-4 auto-rows-[9rem] sm:auto-rows-[11rem] gap-4"
        style={{ gridAutoFlow: "dense" }}
      >
        {tiles.map((p, i) => (
          <div
            key={p.id}
            className={`${i === 0 ? "col-span-2 row-span-2" : "col-span-1 row-span-1"} ${visible ? "card-slide-in" : "opacity-0"}`}
            style={{ animationDelay: `${i * 0.08}s` }}
          >
            <BentoTile p={p} settings={settings} theme={theme} large={i === 0} />
          </div>
        ))}
      </div>

      {hasPages && (
        <div className="flex items-center justify-center gap-3 mt-5">
          <button
            type="button"
            aria-label="Previous products"
            onClick={() => setPageIdx((i) => (i - 1 + pages.length) % pages.length)}
            className="w-9 h-9 rounded-full bg-white shadow-sm border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition"
          >
            <ChevronLeft size={16} />
          </button>
          <div className="flex items-center gap-1.5">
            {pages.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${i === pageIdx ? `w-5 ${theme.dot}` : "w-1.5 bg-slate-300"}`}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="Next products"
            onClick={() => setPageIdx((i) => (i + 1) % pages.length)}
            className="w-9 h-9 rounded-full bg-white shadow-sm border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

// Section 1 shows 3 (big) cards, section 2 shows 4, section 3 shows 5, then it
// repeats — a fixed rhythm independent of how many categories actually exist.
const SECTION_CARD_CYCLE = [3, 4, 5];

// The 4th section (index 3) is called out to show 4 cards at the same large
// size as a 3-card row instead of the usual 3, overriding the cycle above.
const BIG_CARD_OVERRIDE_INDEX = 3;

// Each category cycles through its own color + icon identity so the page doesn't
// read as one long repeating template — independent of the card-count cycle above.
// Every band's gradient starts and ends at white (from-white ... to-white) so
// adjacent sections always meet white-on-white — the color only blooms in the
// middle of each band — instead of two saturated tones butting into a hard seam.
const SECTION_THEMES = [
  {
    icon: Smartphone, bg: "from-white via-sky-100 to-white", blob: "bg-sky-400/40",
    accent: "text-sky-600", tile: "bg-sky-100", chipHover: "hover:bg-sky-600",
    heading: "bg-gradient-to-r from-sky-700 to-blue-500 bg-clip-text text-transparent", dot: "bg-sky-500",
  },
  {
    icon: Headphones, bg: "from-white via-violet-100 to-white", blob: "bg-violet-400/40",
    accent: "text-violet-600", tile: "bg-violet-100", chipHover: "hover:bg-violet-600",
    heading: "bg-gradient-to-r from-violet-700 to-fuchsia-500 bg-clip-text text-transparent", dot: "bg-violet-500",
  },
  {
    icon: ShieldCheck, bg: "from-white via-emerald-100 to-white", blob: "bg-emerald-400/40",
    accent: "text-emerald-600", tile: "bg-emerald-100", chipHover: "hover:bg-emerald-600",
    heading: "bg-gradient-to-r from-emerald-700 to-teal-500 bg-clip-text text-transparent", dot: "bg-emerald-500",
  },
  {
    icon: Zap, bg: "from-white via-amber-100 to-white", blob: "bg-amber-400/40",
    accent: "text-amber-600", tile: "bg-amber-100", chipHover: "hover:bg-amber-600",
    heading: "bg-gradient-to-r from-amber-600 to-orange-500 bg-clip-text text-transparent", dot: "bg-amber-500",
  },
];

// A plain, uncolored theme used on every other section so the colorful ones read
// as deliberate accents against a calm backdrop, instead of the whole page
// turning into one unbroken wall of color.
const NEUTRAL_THEME = {
  icon: Layers, bg: "from-white via-slate-50 to-white", blob: "bg-slate-200/0",
  accent: "text-slate-600", tile: "bg-slate-100", chipHover: "hover:bg-slate-700",
  heading: "text-slate-800", dot: "bg-slate-500",
};

function sectionTheme(idx) {
  return idx % 2 === 0 ? SECTION_THEMES[Math.floor(idx / 2) % SECTION_THEMES.length] : NEUTRAL_THEME;
}

function CategorySection({ s, items, perView, theme, index, settings, bigCards = false }) {
  const [panelRef, visible] = useReveal();
  const Icon = theme.icon;
  const layout = index % 3; // 0 = grid/carousel, 1 = spotlight, 2 = bento mosaic
  return (
    <section
      ref={panelRef}
      id={slugify(s.title)}
      className={`relative overflow-hidden w-full bg-gradient-to-b ${theme.bg} py-14 sm:py-20 scroll-mt-16`}
    >
      <div className={`hero-glow hero-glow-drift absolute -right-20 -top-20 w-80 h-80 rounded-full blur-3xl ${theme.blob}`} />
      <div className={`hero-glow hero-glow-drift absolute -left-16 bottom-0 w-64 h-64 rounded-full blur-3xl ${theme.blob} opacity-60`} style={{ animationDelay: "1.5s" }} />
      <div className={`absolute right-4 sm:right-10 -bottom-6 text-[8rem] sm:text-[11rem] font-black leading-none select-none pointer-events-none opacity-[0.06] ${theme.accent}`}>
        {String(index + 1).padStart(2, "0")}
      </div>

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
        <div className={`mb-8 flex items-end justify-between flex-wrap gap-3 ${visible ? "reveal-up" : "opacity-0"}`}>
          <div className="flex items-center gap-3">
            <span className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm shrink-0 ${theme.tile} ${theme.accent}`}>
              <Icon size={20} />
            </span>
            <div>
              <span className={`inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide px-3 py-1 rounded-full bg-white/80 shadow-sm ${theme.accent}`}>
                <Sparkles size={11} /> Collection
              </span>
              <h2 className={`text-xl sm:text-3xl font-extrabold mt-2 ${theme.heading}`}>{s.title}</h2>
              {s.subtitle && <p className="text-sm text-slate-500 mt-1">{s.subtitle}</p>}
            </div>
          </div>
        </div>

        <div className="relative">
          {layout === 1 ? (
            <ProductSpotlight items={items} settings={settings} theme={theme} />
          ) : layout === 2 ? (
            <BentoGrid items={items} settings={settings} theme={theme} />
          ) : (
            <ProductRow items={items} settings={settings} perView={perView} theme={theme} autoSlide={index === 0} big={bigCards} />
          )}
        </div>
      </div>
    </section>
  );
}

const FEATURES = [
  { icon: BadgeCheck, title: "100% Genuine Products", text: "Every device and accessory is sourced from authorized distributors only.", color: "text-sky-600 bg-sky-50" },
  { icon: Truck, title: "Doorstep Delivery", text: "Order on WhatsApp and get it delivered to your home, same day in most cases.", color: "text-emerald-600 bg-emerald-50" },
  { icon: Wallet, title: "Best Price Guarantee", text: "Competitive local pricing with easy exchange and EMI options available.", color: "text-amber-600 bg-amber-50" },
  { icon: Headphones, title: "After-Sales Support", text: "Repairs, warranty claims and service handled right here at our store.", color: "text-violet-600 bg-violet-50" },
];

// Things the shop does beyond selling new products — distinct from the
// product-catalog sections above, so each gets its own WhatsApp CTA message
// instead of linking to a product.
const SERVICES = [
  {
    icon: Smartphone, title: "Buy Refurbished Mobiles",
    text: "Certified, quality-checked refurbished phones at honest prices, backed by a warranty.",
    cta: "Ask About Refurbished Phones",
    accent: "text-sky-600", tile: "bg-sky-100", glow: "bg-sky-400/40",
  },
  {
    icon: RefreshCw, title: "Sell Your Old Mobile",
    text: "Get an instant valuation and the best price for your used phone, paid on the spot.",
    cta: "Get a Valuation",
    accent: "text-emerald-600", tile: "bg-emerald-100", glow: "bg-emerald-400/40",
  },
  {
    icon: ShoppingBag, title: "Mobile Accessories",
    text: "Cases, chargers, cables, earphones and more — genuine accessories for every device.",
    cta: "Ask About Accessories",
    accent: "text-amber-600", tile: "bg-amber-100", glow: "bg-amber-400/40",
  },
  {
    icon: Wrench, title: "Mobile Repairing",
    text: "Screen, battery, charging port and software issues diagnosed and fixed by trained technicians.",
    cta: "Book a Repair",
    accent: "text-violet-600", tile: "bg-violet-100", glow: "bg-violet-400/40",
  },
];

function ServicesSection({ settings }) {
  const [ref, visible] = useReveal();
  return (
    <section
      id="services"
      ref={ref}
      className="relative overflow-hidden w-full bg-gradient-to-b from-white via-indigo-50 to-white py-14 sm:py-20 scroll-mt-16"
    >
      <div className="hero-glow hero-glow-drift absolute -left-20 -top-20 w-80 h-80 rounded-full blur-3xl bg-indigo-400/30" />
      <div className="hero-glow hero-glow-drift absolute -right-16 bottom-0 w-64 h-64 rounded-full blur-3xl bg-indigo-300/30" style={{ animationDelay: "1.5s" }} />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
        <div className={`text-center max-w-xl mx-auto mb-10 ${visible ? "reveal-up" : "opacity-0"}`}>
          <Eyebrow><Sparkles size={12} /> Services</Eyebrow>
          <h2 className="text-xl sm:text-3xl font-extrabold text-slate-800 mt-3">More than just a mobile store</h2>
          <p className="text-sm text-slate-500 mt-2">Buying, selling, accessorizing or repairing — we've got it covered.</p>
        </div>

        {/* Horizontal scroll-snap slider on phones (one card at a time reads
            better than a cramped single column), plain grid from sm up. */}
        <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-5 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory px-1 -mx-1 sm:px-0 sm:mx-0 pb-2 sm:pb-0">
          {SERVICES.map(({ icon: Icon, title, text, cta, accent, tile, glow }, i) => {
            const msg = `Hi ${settings.shopName}, I'm interested in: ${title}.`;
            return (
              <div
                key={title}
                className={`group relative h-full flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-5 transition-all duration-300 hover:-translate-y-1.5 shrink-0 snap-start w-[78%] sm:w-auto sm:shrink ${visible ? "reveal-up" : "opacity-0"}`}
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className={`absolute -right-6 -top-6 w-20 h-20 rounded-full blur-2xl opacity-60 ${glow}`} />
                <div className={`relative w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${tile} ${accent}`}>
                  <Icon size={22} />
                </div>
                <h3 className="relative font-semibold text-slate-800 mb-1.5">{title}</h3>
                <p className="relative text-xs text-slate-500 leading-relaxed flex-1">{text}</p>
                <a
                  href={waLink(settings.whatsapp, msg)}
                  target="_blank" rel="noopener noreferrer"
                  className="relative mt-4 inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold py-2.5 rounded-lg transition"
                >
                  <MessageCircle size={14} /> {cta}
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function WhyChooseUs() {
  const [ref, visible] = useReveal();
  return (
    <section ref={ref} className="relative w-full overflow-hidden bg-gradient-to-b from-white via-brand-50/40 to-white py-14 sm:py-20">
      <div className="absolute -left-16 -top-16 w-64 h-64 bg-brand-100/60 rounded-full blur-3xl hero-glow-drift" />
      <div className="absolute -right-16 -bottom-16 w-64 h-64 bg-emerald-100/50 rounded-full blur-3xl hero-glow-drift" style={{ animationDelay: "2s" }} />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-xl mx-auto mb-10">
          <Eyebrow><Award size={12} /> Why Choose Us</Eyebrow>
          <h2 className="text-xl sm:text-3xl font-bold text-slate-800 mt-3">Trusted by the local community</h2>
        </div>
        {/* Compact horizontal icon+text rows on phones instead of tall
            identical centered cards; becomes the centered card grid from sm up. */}
        <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-6">
          {FEATURES.map(({ icon: Icon, title, text, color }, i) => (
            <div
              key={title}
              className={`group flex items-center gap-3 text-left sm:flex-col sm:text-center rounded-xl p-3 sm:p-4 bg-white/80 backdrop-blur-sm border border-white shadow-sm transition hover:-translate-y-1.5 ${visible ? "reveal-up" : "opacity-0"}`}
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 sm:mx-auto sm:mb-3 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${color}`}>
                <Icon size={20} className="sm:hidden" />
                <Icon size={22} className="hidden sm:block" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-slate-800 text-sm sm:mb-1.5">{title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AboutSection({ settings }) {
  const [ref, visible] = useReveal();
  const badges = [
    { icon: BadgeCheck, text: "Genuine Products" },
    { icon: ShieldCheck, text: "Verified Warranty" },
    { icon: Headphones, text: "Local Support" },
  ];
  return (
    <section ref={ref} id="about" className="relative w-full overflow-hidden bg-slate-900 text-slate-200 py-16 sm:py-24 scroll-mt-16">
      <div className="hero-dot-grid absolute inset-0 opacity-20" />
      <div className="absolute -right-10 -top-10 w-72 h-72 bg-brand-600/20 rounded-full blur-3xl hero-glow-drift" />
      <div className="absolute -left-10 -bottom-16 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl hero-glow-drift" style={{ animationDelay: "2s" }} />
      <div className={`relative max-w-6xl mx-auto px-4 sm:px-6 ${visible ? "reveal-up" : "opacity-0"}`}>
        <div className="max-w-2xl">
          <Eyebrow tone="dark"><ShieldCheck size={13} /> About Us</Eyebrow>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-3 mb-3">{settings.shopName}</h2>
          <p className="text-sm text-slate-300 whitespace-pre-line leading-relaxed">{settings.aboutText}</p>
          <div className="flex flex-wrap gap-3 mt-6">
            {badges.map(({ icon: Icon, text }) => (
              <span key={text} className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur px-3 py-1.5 rounded-full text-xs font-medium text-slate-100">
                <Icon size={13} className="text-emerald-400" /> {text}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// Always a fixed single-row horizontal scroller (scrollbar hidden) on every
// screen size, regardless of how many categories exist — never wraps into
// multiple rows, so the floating bar's height never grows with more categories.
// Centered so a handful of chips still looks deliberate; the user just swipes
// or trackpad-scrolls through the row once it overflows, no arrow buttons.
function CategoryChipBar({ visibleSections, bySection }) {
  const trackRef = useRef(null);
  const dragRef = useRef({ down: false, startX: 0, startScroll: 0, moved: false });

  // Laptop/desktop users have neither touch-swipe nor (usually) a horizontal
  // trackpad gesture, so without this the row is only reachable on mobile.
  // Vertical mouse-wheel scroll is redirected to horizontal, and a plain
  // click-and-drag also pans the row.
  const onWheel = (e) => {
    const el = trackRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    el.scrollLeft += e.deltaY;
  };
  const onMouseDown = (e) => {
    const el = trackRef.current;
    if (!el) return;
    dragRef.current = { down: true, startX: e.pageX, startScroll: el.scrollLeft, moved: false };
  };
  const onMouseMove = (e) => {
    const d = dragRef.current;
    const el = trackRef.current;
    if (!d.down || !el) return;
    const delta = e.pageX - d.startX;
    if (Math.abs(delta) > 3) d.moved = true;
    el.scrollLeft = d.startScroll - delta;
  };
  const endDrag = () => { dragRef.current.down = false; };
  const onClickCapture = (e) => {
    if (dragRef.current.moved) { e.preventDefault(); e.stopPropagation(); }
  };

  const renderChip = (s, i) => {
    const theme = SECTION_THEMES[i % SECTION_THEMES.length];
    const Icon = theme.icon;
    return (
      <a key={s.id} href={`#${slugify(s.title)}`}
        className={`chip-pop group inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-50 text-slate-600 hover:text-white text-sm font-medium transition-all hover:-translate-y-0.5 shrink-0 snap-start ${theme.chipHover}`}
        style={{ animationDelay: `${i * 0.08}s` }}
      >
        <span className={`w-6 h-6 rounded-lg ${theme.tile} group-hover:bg-white/20 flex items-center justify-center shrink-0 transition`}>
          <Icon size={12} className={`${theme.accent} group-hover:text-white transition`} />
        </span>
        {s.title}
        <span className="text-[10px] font-semibold text-slate-500 group-hover:text-white/80 transition">{(bySection[s.id] || []).length}</span>
      </a>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-6 relative z-10">
      <div className="relative bg-white rounded-2xl shadow-lg border border-slate-100 p-4">
        <div
          ref={trackRef}
          onWheel={onWheel}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={endDrag}
          onMouseLeave={endDrag}
          onClickCapture={onClickCapture}
          className="flex justify-center gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth px-1 cursor-grab active:cursor-grabbing"
        >
          {visibleSections.map(renderChip)}
        </div>
      </div>
    </div>
  );
}

// Rendered until the real settings load, so the header/hero/footer keep the
// exact same structure the whole time instead of popping in from a blank
// page once the fetch resolves (the single biggest source of layout shift
// on this page).
const DEFAULT_SETTINGS = {
  shopName: "Vande Bharat Mobile Shop",
  tagline: "Your trusted neighbourhood mobile store",
  heroHeading: "Genuine mobiles & accessories, delivered to your door",
  heroSubheading: "Browse our catalog and chat with us on WhatsApp for instant help.",
  aboutText: " ",
  phone: "", whatsapp: "", email: "", address: "",
  logoPath: null, heroImagePath: null,
};

export default function Landing() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [sections, setSections] = useState([]);
  const [products, setProducts] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);

  useEffect(() => {
    CatalogBootstrapService.get().then(({ settings, sections, products }) => {
      setSettings(settings);
      setSections(sections);
      setProducts(products);
      setLoaded(true);
    });
  }, []);

  const bySection = useMemo(() => {
    const map = {};
    products.filter((p) => p.visible).forEach((p) => {
      const key = p.sectionId || "none";
      if (!map[key]) map[key] = [];
      map[key].push(p);
    });
    return map;
  }, [products]);

  const visibleSections = sections.filter((s) => s.visible && (bySection[s.id] || []).length > 0);
  const totalProducts = products.filter((p) => p.visible).length;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* top trust strip */}
      <div className="bg-slate-900 text-slate-300 text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between">
          <span className="hidden sm:inline">Genuine products · Doorstep service · Instant WhatsApp support</span>
          <span className="sm:hidden">Genuine products · Doorstep service</span>
          {settings.email && (
            <a href={`mailto:${settings.email}`} className="hidden sm:inline-flex items-center gap-1.5 hover:text-white">
              <Mail size={12} /> {settings.email}
            </a>
          )}
        </div>
      </div>

      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            {settings.logoPath ? (
              <img src={settings.logoPath} alt={settings.shopName} width={40} height={40} fetchPriority="high" className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-contain shrink-0" />
            ) : (
              <picture>
                <source srcSet="/branding/vande-bharat-logo-160.webp 1x, /branding/vande-bharat-logo-320.webp 2x" type="image/webp" />
                <img src="/branding/vande-bharat-logo-160.png" alt={settings.shopName} width={40} height={40} fetchPriority="high" className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-contain shrink-0" />
              </picture>
            )}
            <span className="font-bold text-slate-800 text-base sm:text-lg leading-none truncate">{settings.shopName}</span>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 whitespace-nowrap">
            <a href="#top" className="hover:text-brand-600 transition">Home</a>

            <div className="relative" onMouseEnter={() => setCatOpen(true)} onMouseLeave={() => setCatOpen(false)}>
              <button
                onClick={() => setCatOpen((o) => !o)}
                className="inline-flex items-center gap-1 hover:text-brand-600 transition"
              >
                Categories <ChevronDown size={14} className={`transition-transform ${catOpen ? "rotate-180" : ""}`} />
              </button>
              {catOpen && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2 w-60 z-40">
                  <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-2">
                    {visibleSections.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-slate-500">No categories yet</div>
                    ) : (
                      visibleSections.map((s) => (
                        <a
                          key={s.id}
                          href={`#${slugify(s.title)}`}
                          onClick={() => setCatOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-600 hover:bg-brand-50 hover:text-brand-700 transition"
                        >
                          <Layers size={14} className="text-brand-500 shrink-0" /> {s.title}
                        </a>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <a href="#services" className="hover:text-brand-600 transition">Services</a>
            <a href="#about" className="hover:text-brand-600 transition">About</a>
            <a href="#contact" className="hover:text-brand-600 transition">Contact</a>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {settings.phone && (
              <a href={`tel:${settings.phone}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-600">
                <Phone size={15} /> {settings.phone}
              </a>
            )}
            <a
              href={waLink(settings.whatsapp, `Hi ${settings.shopName}, I have a question.`)}
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold px-3.5 py-2 rounded-lg transition shadow-sm"
            >
              <MessageCircle size={15} /> WhatsApp Us
            </a>
          </div>

          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="lg:hidden text-slate-600 p-1.5 shrink-0"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 sm:px-6 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium text-slate-600">
              <a href="#top" onClick={() => setMenuOpen(false)} className="py-1.5">Home</a>
              {visibleSections.map((s) => (
                <a key={s.id} href={`#${slugify(s.title)}`} onClick={() => setMenuOpen(false)} className="py-1.5">{s.title}</a>
              ))}
              <a href="#services" onClick={() => setMenuOpen(false)} className="py-1.5">Services</a>
              <a href="#about" onClick={() => setMenuOpen(false)} className="py-1.5">About</a>
              <a href="#contact" onClick={() => setMenuOpen(false)} className="py-1.5">Contact</a>
            </div>
            <div className="md:hidden flex flex-col gap-2 pt-2 border-t border-slate-100">
              {settings.phone && (
                <a href={`tel:${settings.phone}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600">
                  <Phone size={15} /> {settings.phone}
                </a>
              )}
              <a
                href={waLink(settings.whatsapp, `Hi ${settings.shopName}, I have a question.`)}
                target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 bg-emerald-500 text-white text-sm font-semibold px-3.5 py-2.5 rounded-lg"
              >
                <MessageCircle size={15} /> WhatsApp Us
              </a>
            </div>
          </div>
        )}
      </header>

      {/* HERO */}
      <section id="top" className="relative overflow-hidden text-white scroll-mt-16"
        style={{ background: "radial-gradient(900px circle at 12% -10%, rgba(59,130,246,0.45), transparent 60%), radial-gradient(700px circle at 95% 0%, rgba(16,185,129,0.25), transparent 55%), linear-gradient(180deg, #0b1324 0%, #0f1b33 55%, #0b1324 100%)" }}>
        <div className="hero-dot-grid absolute inset-0 opacity-40" />
        {settings.heroImagePath && (
          <img src={settings.heroImagePath} alt="" width={1600} height={900} fetchPriority="high" className="absolute inset-0 w-full h-full object-cover opacity-20" />
        )}

        {/* ambient floating particles scattered across the whole banner */}
        <div className="hero-particle absolute left-[8%] top-[20%] w-3 h-3 rounded-full bg-brand-400/70 blur-[1px]" />
        <div className="hero-particle absolute left-[22%] top-[70%] w-2 h-2 rounded-full bg-emerald-400/70" style={{ animationDelay: "1.2s" }} />
        <div className="hero-particle absolute left-[45%] top-[12%] w-2.5 h-2.5 rounded-full bg-amber-300/60" style={{ animationDelay: "2.1s" }} />
        <div className="hero-particle absolute right-[30%] top-[18%] w-2 h-2 rounded-full bg-sky-300/70" style={{ animationDelay: "0.6s" }} />
        <div className="hero-particle absolute right-[12%] bottom-[14%] w-3 h-3 rounded-full bg-violet-400/60 blur-[1px]" style={{ animationDelay: "1.8s" }} />
        <div className="hero-particle absolute left-[60%] bottom-[8%] w-2 h-2 rounded-full bg-rose-300/60" style={{ animationDelay: "2.6s" }} />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="fade-up-1"><Eyebrow tone="dark"><Star size={13} className="text-amber-300" /> {settings.tagline}</Eyebrow></div>
            <h1 className="fade-up-2 text-3xl sm:text-5xl font-bold leading-[1.1] mt-5 mb-5">{settings.heroHeading}</h1>
            <p className="fade-up-2 text-slate-300 text-sm sm:text-base max-w-md mb-8">{settings.heroSubheading}</p>
            <div className="fade-up-3 flex flex-wrap gap-3">
              <a
                href={waLink(settings.whatsapp, `Hi ${settings.shopName}, I'd like to know more about your products.`)}
                target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold px-6 py-3 rounded-xl shadow-lg shadow-emerald-500/20 transition hover:scale-105"
              >
                <MessageCircle size={18} /> Chat on WhatsApp
              </a>
              {visibleSections[0] && (
                <a href={`#${slugify(visibleSections[0].title)}`}
                  className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold px-6 py-3 rounded-xl border border-white/20 transition backdrop-blur hover:scale-105">
                  Browse Catalog
                </a>
              )}
            </div>
            <div className="fade-up-3 flex flex-wrap gap-x-8 gap-y-3 mt-10 pt-8 border-t border-white/10">
              <div><div className="text-2xl font-bold">{totalProducts}+</div><div className="text-xs text-slate-400">Products Listed</div></div>
              <div><div className="text-2xl font-bold">500+</div><div className="text-xs text-slate-400">Happy Customers</div></div>
              <div><div className="text-2xl font-bold">4.8★</div><div className="text-xs text-slate-400">Average Rating</div></div>
            </div>
          </div>

          <div className="hero-phone-wrap relative hidden lg:flex items-center justify-center h-[30rem]">
            <div className="hero-glow hero-glow-drift absolute w-80 h-80 bg-brand-500/40 rounded-full blur-3xl" />
            <div className="hero-glow hero-glow-drift absolute w-64 h-64 bg-emerald-400/20 rounded-full blur-3xl translate-x-24 translate-y-10" style={{ animationDelay: "1s" }} />

            {/* rotating radar rings for a tech, non-generic feel */}
            <svg className="hero-radar absolute w-96 h-96 opacity-25" viewBox="0 0 200 200" fill="none">
              <circle cx="100" cy="100" r="92" stroke="#60a5fa" strokeWidth="0.75" strokeDasharray="2 6" />
              <circle cx="100" cy="100" r="70" stroke="#34d399" strokeWidth="0.75" strokeDasharray="1 5" />
            </svg>

            <div className="hero-phone relative w-56 h-[26rem]" style={{ transformStyle: "preserve-3d" }}>
              {/* drop shadow beneath, offset to sell the tilt */}
              <div className="absolute -bottom-6 left-6 w-44 h-10 bg-black/50 rounded-full blur-2xl" />

              <div
                className="relative w-full h-full rounded-[2.5rem] border-[6px] border-slate-700 flex flex-col items-center p-3 overflow-hidden"
                style={{
                  background: "linear-gradient(145deg, #1e293b, #0f172a)",
                  boxShadow: "0 30px 60px -15px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,255,255,0.15), inset 0 -2px 6px rgba(0,0,0,0.5)",
                }}
              >
                <div className="w-20 h-2 bg-slate-900/60 rounded-full mb-4 mt-1 shrink-0" />
                <div
                  className="relative flex-1 w-full rounded-2xl overflow-hidden p-3.5 flex flex-col"
                  style={{ background: "linear-gradient(160deg, #60a5fa 0%, #2563eb 55%, #1e3a8a 100%)", boxShadow: "inset 0 2px 12px rgba(255,255,255,0.25), inset 0 -6px 16px rgba(0,0,0,0.3)" }}
                >
                  {/* mini status row */}
                  <div className="flex items-center justify-between text-white/80 text-[9px] font-semibold px-0.5 mb-3">
                    <span>9:41</span>
                    <div className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-300" />
                      <span>LTE</span>
                    </div>
                  </div>

                  {/* animated app icon grid */}
                  <div className="grid grid-cols-3 gap-2.5 mb-3">
                    {[
                      [Camera, "bg-rose-400"], [Music2, "bg-amber-400"], [ImageIcon, "bg-emerald-400"],
                      [Gamepad2, "bg-violet-400"], [Globe, "bg-sky-400"], [SettingsIcon, "bg-fuchsia-400"],
                    ].map(([Icon, color], i) => (
                      <div key={i} className={`hero-icon-pop ${color} rounded-xl aspect-square flex items-center justify-center shadow-md`}
                        style={{ animationDelay: `${0.5 + i * 0.12}s` }}>
                        <Icon size={15} className="text-white" />
                      </div>
                    ))}
                  </div>

                  <div className="flex-1 flex flex-col items-center justify-center gap-2">
                    <Smartphone size={34} className="text-white/30" />
                    <div className="hero-typing flex items-center gap-1 bg-white/15 rounded-full px-2.5 py-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
                      <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
                      <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
                    </div>
                  </div>

                  {/* popping whatsapp-style notification */}
                  <div className="hero-notif absolute top-14 left-2 right-2 bg-white rounded-xl shadow-xl px-3 py-2 flex items-center gap-2">
                    <div className="bg-emerald-500 rounded-full p-1.5 shrink-0"><MessageCircle size={12} className="text-white" /></div>
                    <div className="min-w-0">
                      <div className="text-[9px] font-semibold text-slate-800">New WhatsApp message</div>
                      <div className="text-[8px] text-slate-500 truncate">Is this product available?</div>
                    </div>
                  </div>

                  {/* glossy sheen sweep */}
                  <div className="hero-sheen absolute -inset-y-1/2 -inset-x-1/2 w-1/3 bg-white/20 blur-md pointer-events-none" />
                </div>
                <div className="w-10 h-10 rounded-full border-2 border-slate-500/70 mt-4 mb-1 shrink-0 relative" style={{ boxShadow: "inset 0 1px 3px rgba(0,0,0,0.6)" }}>
                  <span className="hero-ring absolute inset-0 rounded-full border-2 border-emerald-400" />
                </div>
              </div>

              {/* side buttons for realism */}
              <div className="absolute -left-1.5 top-20 w-1.5 h-8 bg-slate-600 rounded-l" />
              <div className="absolute -left-1.5 top-32 w-1.5 h-12 bg-slate-600 rounded-l" />
              <div className="absolute -right-1.5 top-28 w-1.5 h-16 bg-slate-600 rounded-r" />
            </div>

            <div className="hero-chip-float-1 absolute -left-2 sm:-left-8 top-10 bg-white text-slate-800 rounded-xl shadow-2xl px-4 py-2.5 flex items-center gap-2 text-xs font-semibold">
              <BadgeCheck size={16} className="text-brand-600" /> Genuine Products
            </div>
            <div className="hero-chip-float-2 absolute -right-2 sm:-right-6 bottom-20 bg-white text-slate-800 rounded-xl shadow-2xl px-4 py-2.5 flex items-center gap-2 text-xs font-semibold">
              <Truck size={16} className="text-emerald-600" /> Doorstep Service
            </div>
            <div className="hero-chip-float-3 absolute left-6 sm:left-2 -bottom-4 bg-white text-slate-800 rounded-xl shadow-2xl px-4 py-2.5 flex items-center gap-2 text-xs font-semibold">
              <Star size={16} className="text-amber-500 fill-amber-500" /> 4.8★ Rated
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY CHIPS */}
      {visibleSections.length > 0 && <CategoryChipBar visibleSections={visibleSections} bySection={bySection} />}

      <main>
        {!loaded && <CatalogSkeleton />}
        {loaded && visibleSections.length === 0 && (
          <p className="text-center text-slate-500 py-20 max-w-6xl mx-auto px-4 sm:px-6">Catalog coming soon. Please check back shortly.</p>
        )}

        {visibleSections.map((s, idx) => {
          const items = bySection[s.id] || [];
          const isBigOverride = idx === BIG_CARD_OVERRIDE_INDEX;
          const perView = isBigOverride ? 4 : SECTION_CARD_CYCLE[idx % SECTION_CARD_CYCLE.length];
          const theme = sectionTheme(idx);
          return (
            <CategorySection key={s.id} s={s} items={items} perView={perView} theme={theme} index={idx} settings={settings} bigCards={isBigOverride} />
          );
        })}

        <ServicesSection settings={settings} />

        {/* WHY CHOOSE US */}
        <WhyChooseUs />

        {settings.aboutText && <AboutSection settings={settings} />}
      </main>

      <footer id="contact" className="bg-slate-900 text-slate-300 border-t border-slate-800 scroll-mt-16 relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-500/60 to-transparent" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid sm:grid-cols-3 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2 mb-3">
              {settings.logoPath ? (
                <img src={settings.logoPath} alt={settings.shopName} width={32} height={32} loading="lazy" className="w-8 h-8 rounded-lg object-contain" />
              ) : (
                <picture>
                  <source srcSet="/branding/vande-bharat-logo-160.webp" type="image/webp" />
                  <img src="/branding/vande-bharat-logo-160.png" alt={settings.shopName} width={32} height={32} loading="lazy" className="w-8 h-8 rounded-lg object-contain" />
                </picture>
              )}
              <h3 className="text-white font-semibold">{settings.shopName}</h3>
            </div>
            <p className="text-slate-400 leading-relaxed">{settings.tagline}</p>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-3">Contact</h3>
            {settings.phone && <a href={`tel:${settings.phone}`} className="flex items-center gap-2 mb-2 text-slate-400 hover:text-white transition w-fit"><Phone size={14} /> {settings.phone}</a>}
            {settings.email && <a href={`mailto:${settings.email}`} className="flex items-center gap-2 mb-2 text-slate-400 hover:text-white transition w-fit"><Mail size={14} /> {settings.email}</a>}
            {settings.address && <p className="flex items-center gap-2 text-slate-400"><MapPin size={14} /> {settings.address}</p>}
          </div>
          <div>
            <h3 className="text-white font-semibold mb-3">Enquire Instantly</h3>
            <p className="text-slate-400 mb-3">Have a question about a product? Message us directly.</p>
            <a
              href={waLink(settings.whatsapp, `Hi ${settings.shopName}, I'd like to enquire about a product.`)}
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white px-3.5 py-2 rounded-lg font-medium transition hover:scale-105"
            >
              <MessageCircle size={15} /> Message on WhatsApp
            </a>
          </div>
        </div>
        <div className="border-t border-slate-800 flex items-center justify-center gap-3 text-center text-xs text-slate-400 py-4">
          © {new Date().getFullYear()} {settings.shopName}. All rights reserved.
          <a href="#top" className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition">
            <ArrowUp size={12} /> Top
          </a>
        </div>
      </footer>

      <a
        href={waLink(settings.whatsapp, `Hi ${settings.shopName}, I have a question.`)}
        target="_blank" rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 bg-emerald-500 hover:bg-emerald-600 text-white p-4 rounded-full shadow-lg hover:scale-105 transition"
        title="Chat on WhatsApp"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle size={22} />
      </a>
    </div>
  );
}
