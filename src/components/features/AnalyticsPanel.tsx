"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Translations } from "@/lib/i18n/translations";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

// Reports & Analytics (feature 5): one panel, three readers. A role switcher shows what the
// warehouse (its manager, and an owner of several warehouses), a dispatcher and a carrier each
// see in logistiq.cloud, with sample figures labelled as such. Every tile mirrors a real card of
// the Logistiq dashboard (origin/main, 2026-11-28):
//   - warehouse: the home's Live, Statistics (today/yesterday) and Period statistics cards
//     (components/dashboard/DashboardLiveStats, DashboardStats, DashboardPeriodStats), the ramps
//     overview, the yard map's utilisation thresholds (>85 red, >60 amber: yard/kpi/*) and the
//     owner's per-warehouse cards (WarehousesDashboardSection, WarehouseOverviewCard);
//   - dispatcher: the same cards, bound to its departments, with the department switcher, and the
//     yard map's department card (docks, utilisation, active, waiting, loading/unloading/both);
//   - carrier: CarrierDashboardSection's KPIs, 6-month trend, completion ring and top warehouses,
//     and the Activity page's per-driver table (carrier-activity).
// The tabs are real buttons; the figures are an illustration (aria-hidden), and the page's
// AnalyticsAudiences section says the same in text. It cycles the roles until a visitor picks one,
// pauses off-screen, and holds still under reduced motion. The first render (server and client)
// is the warehouse with every figure whole, so hydration never differs (CLAUDE.md, rule 6).

type Role = 0 | 1 | 2;
const ROLES: Role[] = [0, 1, 2];
const CYCLE_MS = 7000;
const TWEEN_MS = 800;

// the product's chart palette (yard/kpi/hooks/useChartTheme.ts)
const C = { loading: "#3b82f6", unloading: "#f97316", both: "#8b5cf6", ok: "#10b981", warn: "#f59e0b", crit: "#ef4444", cyan: "#22d3ee" };
const utilColor = (u: number) => (u > 85 ? C.crit : u > 60 ? C.warn : C.ok);

// Count-up and chart growth of a role coming on screen: 0 → 1 over TWEEN_MS, ease-out.
function grow(raf: { current: number }, set: (v: number) => void) {
  cancelAnimationFrame(raf.current);
  const start = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / TWEEN_MS);
    set(1 - Math.pow(1 - p, 3));
    if (p < 1) raf.current = requestAnimationFrame(step);
  };
  set(0);
  raf.current = requestAnimationFrame(step);
}

const card = "rounded-xl border border-slate-700/80 bg-slate-800/60 p-3 lg:p-4 min-w-0";
const cardTitle = "text-[11px] lg:text-xs font-semibold uppercase tracking-wide text-slate-400";

export function AnalyticsPanel({ t }: { t: Translations }) {
  const a = t.f5Page;
  const reduced = usePrefersReducedMotion();
  const [role, setRole] = useState<Role>(0);
  const [tween, setTween] = useState(1); // 0..1: count-up and chart growth of the role on screen
  const [picked, setPicked] = useState(false); // a visitor chose a role: the cycle stops
  const rootRef = useRef<HTMLDivElement>(null);
  const visible = useRef(true);
  const raf = useRef(0);
  const anim = reduced ? 1 : tween;

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const frame = raf; // the pending count-up frame, a number, not a node
    const io = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting; }, { threshold: 0.2 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(frame.current); };
  }, []);

  useEffect(() => {
    if (reduced || picked) return;
    const id = setInterval(() => {
      if (!visible.current || document.hidden) return;
      setRole((r) => ((r + 1) % ROLES.length) as Role);
      grow(raf, setTween);
    }, CYCLE_MS);
    return () => clearInterval(id);
  }, [reduced, picked]);

  const pick = (r: Role) => {
    setPicked(true);
    if (r === role) return;
    setRole(r);
    if (!reduced) grow(raf, setTween);
  };

  const n = (v: number) => Math.round(v * anim);
  const labels = [a.rWh, a.rDisp, a.rCar];

  return (
    <div ref={rootRef} className="p-2 sm:p-4 lg:p-6 text-slate-200">
      <div className="rounded-2xl border border-slate-700/70 bg-slate-900/70 overflow-hidden">
        {/* header: the dashboard's bar, the sample-data badge, the role switcher */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 px-3 sm:px-4 py-3 border-b border-slate-700/70 bg-slate-800/60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" aria-hidden="true" className="w-6 h-6 rounded-md" />
          <span className="font-bold text-white text-sm sm:text-base">{a.uiAnalytics}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            {a.sample}
          </span>
          <div role="group" aria-label={a.tabsAria} className="w-full sm:w-auto sm:ml-auto grid grid-cols-3 sm:inline-flex rounded-full bg-slate-800 border border-slate-700 p-1 gap-1">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={r === role}
                onClick={() => pick(r)}
                className={`rounded-full px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${r === role ? "bg-cyan-500/25 text-cyan-100" : "text-slate-400 hover:text-slate-200"}`}
              >
                {labels[r]}
              </button>
            ))}
          </div>
        </div>

        <div aria-hidden="true" className="p-3 sm:p-4 lg:p-5 min-h-[832px] sm:min-h-[736px] lg:min-h-[620px] select-none">
          <div key={role} className="animate-fade-in">
            {role === 0 ? <WarehouseView a={a} n={n} anim={anim} /> : role === 1 ? <DispatcherView a={a} n={n} anim={anim} /> : <CarrierView a={a} n={n} anim={anim} />}
          </div>
        </div>
      </div>
    </div>
  );
}

type ViewProps = { a: Translations["f5Page"]; n: (v: number) => number; anim: number };

const mins = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`);

function Tile({ label, value, dot }: { label: string; value: ReactNode; dot?: string }) {
  return (
    <div className={card}>
      <div className="flex items-start gap-1.5">
        {dot ? <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: dot }} /> : null}
        <span className="text-[11px] lg:text-xs text-slate-400 leading-tight">{label}</span>
      </div>
      <div className="mt-1 text-xl lg:text-2xl font-bold text-white tabular-nums leading-tight">{value}</div>
    </div>
  );
}

function Gauge({ pct, anim }: { pct: number; anim: number }) {
  return (
    <span className="block h-1.5 rounded-full bg-slate-700 overflow-hidden">
      <span className="block h-full rounded-full" style={{ width: `${pct * anim}%`, background: utilColor(pct) }} />
    </span>
  );
}

function Chips({ items, active }: { items: string[]; active: number }) {
  return (
    <span className="flex flex-wrap gap-1">
      {items.map((it, i) => (
        <span key={i} className={`rounded-md px-2 py-0.5 text-[10px] lg:text-[11px] font-semibold whitespace-nowrap ${i === active ? "bg-blue-600 text-white" : "bg-slate-700/60 text-slate-400"}`}>{it}</span>
      ))}
    </span>
  );
}

function Figures({ a, n, f }: { a: ViewProps["a"]; n: ViewProps["n"]; f: [number, number, number, number] }) {
  const rows: [string, string, string][] = [
    [a.kCompleted, `${n(f[0])}`, "text-emerald-300"],
    [a.kCancelled, `${n(f[1])}`, "text-red-300"],
    [a.kWait, mins(n(f[2])), "text-amber-300"],
    [a.kCompletion, mins(n(f[3])), "text-white"],
  ];
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      {rows.map(([l, v, c], i) => (
        <div key={i} className="rounded-lg bg-slate-900/50 px-2.5 py-2 min-w-0">
          <div className={`text-lg lg:text-xl font-bold tabular-nums leading-tight ${c}`}>{v}</div>
          <div className="text-[10px] lg:text-[11px] text-slate-400 leading-tight truncate">{l}</div>
        </div>
      ))}
    </div>
  );
}

function Ramps({ total, busy, label }: { total: number; busy: number[]; label: (i: number) => string }) {
  return (
    <div className="mt-3 grid grid-cols-5 gap-1.5">
      {Array.from({ length: total }, (_, i) => {
        const on = busy.includes(i);
        return (
          <span key={i} className={`flex h-8 lg:h-9 items-center justify-center rounded-md border text-[10px] font-bold ${on ? "border-orange-400/40 bg-orange-500/15 text-orange-200" : "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"}`}>
            {on ? (
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.5" /><circle cx="17" cy="17.5" r="1.5" /></svg>
            ) : label(i)}
          </span>
        );
      })}
    </div>
  );
}

function LiveRow({ a, n, v }: { a: ViewProps["a"]; n: ViewProps["n"]; v: [number, number, number, number] }) {
  const items: [string, string][] = [[a.sWaiting, C.warn], [a.sConfirmed, C.loading], [a.sAssigned, C.both], [a.sProgress, C.ok]];
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>
        <span className={cardTitle}>{a.live}</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 lg:gap-3">
        {items.map(([l, c], i) => <Tile key={i} label={l} value={n(v[i])} dot={c} />)}
      </div>
    </div>
  );
}

function WarehouseView({ a, n, anim }: ViewProps) {
  const util = 70;
  const owners: [string, number, number, number, number][] = [
    ["Cluj", 6, 5, 38, 14],
    ["Iași", 2, 3, 21, 9],
    ["Timișoara", 9, 4, 30, 27],
  ];
  return (
    <div className="flex flex-col gap-3 lg:gap-4">
      <LiveRow a={a} n={n} v={[6, 3, 4, 5]} />
      <div className="grid gap-3 lg:gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className={`${card} hidden lg:block`}>
          <div className="flex items-center justify-between gap-2">
            <span className={cardTitle}>{a.pToday}</span>
            <Chips items={[a.pToday, a.pYesterday]} active={0} />
          </div>
          <Figures a={a} n={n} f={[38, 2, 14, 41]} />
        </div>
        <div className={card}>
          <span className={cardTitle}>{a.period}</span>
          <div className="mt-2"><Chips items={[a.p7d, a.pWeek, a.p30d, a.pMonth]} active={0} /></div>
          <Figures a={a} n={n} f={[286, 9, 16, 43]} />
        </div>
        <div className={card}>
          <div className="flex items-baseline justify-between gap-2">
            <span className={cardTitle}>{a.ramps}</span>
            <span className="text-xs text-slate-300 tabular-nums"><b className="text-white">{n(7)}/10</b> {a.rampsOcc}</span>
          </div>
          <Ramps total={10} busy={[0, 1, 3, 4, 6, 7, 8]} label={(i) => `${i + 1}`} />
          <div className="mt-3 flex items-center justify-between text-[11px] lg:text-xs text-slate-400">
            <span>{a.kUtil}</span>
            <span className="font-bold tabular-nums" style={{ color: utilColor(util) }}>{n(util)}%</span>
          </div>
          <div className="mt-1"><Gauge pct={util} anim={anim} /></div>
          <div className="mt-2 flex items-center justify-between text-[11px] lg:text-xs text-slate-400">
            <span>{a.kDock}</span>
            <span className="font-bold text-white tabular-nums">{mins(n(48))}</span>
          </div>
        </div>
      </div>
      <div className={card}>
        <span className={cardTitle}>{a.owner}</span>
        <table className="mt-2 w-full text-[11px] lg:text-xs tabular-nums">
          <thead>
            <tr className="text-slate-500">
              <th className="py-1 text-left font-medium" />
              <th className="py-1 px-1 text-right font-medium">{a.sWaiting}</th>
              <th className="py-1 px-1 text-right font-medium hidden sm:table-cell">{a.sProgress}</th>
              <th className="py-1 px-1 text-right font-medium">{a.kDoneToday}</th>
              <th className="py-1 pl-1 text-right font-medium">{a.kWait}</th>
            </tr>
          </thead>
          <tbody>
            {owners.map(([w, wait, prog, done, avg]) => (
              <tr key={w} className="border-t border-slate-700/60">
                <td className="py-1.5 font-semibold text-slate-200">{w}</td>
                <td className="py-1.5 px-1 text-right text-amber-300">{n(wait)}</td>
                <td className="py-1.5 px-1 text-right text-slate-300 hidden sm:table-cell">{n(prog)}</td>
                <td className="py-1.5 px-1 text-right text-emerald-300">{n(done)}</td>
                <td className="py-1.5 pl-1 text-right text-white">{mins(n(avg))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Donut({ parts, anim, size = 64 }: { parts: [number, string][]; anim: number; size?: number }) {
  const R = 15.9155, CIRC = 2 * Math.PI * R;
  const total = parts.reduce((s, [v]) => s + v, 0) || 1;
  const fracs = parts.map(([v]) => (v / total) * anim);
  const starts = fracs.map((_, i) => fracs.slice(0, i).reduce((s, x) => s + x, 0));
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} className="-rotate-90 shrink-0">
      <circle cx="18" cy="18" r={R} fill="none" stroke="#334155" strokeWidth="4" />
      {parts.map(([, c], i) => (
        <circle key={i} cx="18" cy="18" r={R} fill="none" stroke={c} strokeWidth="4" strokeDasharray={`${fracs[i] * CIRC} ${CIRC}`} strokeDashoffset={-starts[i] * CIRC} />
      ))}
    </svg>
  );
}

function DispatcherView({ a, n, anim }: ViewProps) {
  const util = 75;
  const types: [number, string, string][] = [[3, C.loading, a.tLoading], [2, C.unloading, a.tUnloading], [1, C.both, a.tBoth]];
  return (
    <div className="flex flex-col gap-3 lg:gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {[a.dFrozen, a.dVeg, a.dDry].map((d, i) => (
          <span key={i} className={`rounded-full border px-3 py-1 text-xs font-semibold ${i === 0 ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-100" : "border-slate-600 bg-slate-800/60 text-slate-400"}`}>{d}</span>
        ))}
        <span className="text-[11px] text-slate-400">· {a.deptScope}</span>
      </div>
      <LiveRow a={a} n={n} v={[2, 1, 2, 3]} />
      <div className="grid gap-3 lg:gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className={card}>
          <div className="flex items-center justify-between gap-2">
            <span className={cardTitle}>{a.pToday}</span>
            <Chips items={[a.pToday, a.pYesterday]} active={0} />
          </div>
          <Figures a={a} n={n} f={[12, 1, 11, 37]} />
        </div>
        <div className={`${card} hidden sm:block`}>
          <span className={cardTitle}>{a.period}</span>
          <div className="mt-2"><Chips items={[a.p7d, a.pWeek, a.p30d, a.pMonth]} active={0} /></div>
          <Figures a={a} n={n} f={[81, 4, 13, 39]} />
        </div>
        <div className={card}>
          <div className="flex items-baseline justify-between gap-2">
            <span className={cardTitle}>{a.ramps} · {a.dFrozen}</span>
            <span className="text-xs text-slate-300 tabular-nums"><b className="text-white">{n(3)}/4</b> {a.rampsOcc}</span>
          </div>
          <Ramps total={4} busy={[0, 1, 3]} label={(i) => `${i + 1}`} />
          <div className="mt-3 flex items-center justify-between text-[11px] lg:text-xs text-slate-400">
            <span>{a.kUtil}</span>
            <span className="font-bold tabular-nums" style={{ color: utilColor(util) }}>{n(util)}%</span>
          </div>
          <div className="mt-1"><Gauge pct={util} anim={anim} /></div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-slate-900/50 px-2.5 py-2"><div className="text-lg font-bold text-white tabular-nums">{n(6)}</div><div className="text-[10px] lg:text-[11px] text-slate-400 truncate">{a.kActive}</div></div>
            <div className="rounded-lg bg-slate-900/50 px-2.5 py-2"><div className="text-lg font-bold text-amber-300 tabular-nums">{n(2)}</div><div className="text-[10px] lg:text-[11px] text-slate-400 truncate">{a.sWaiting}</div></div>
          </div>
        </div>
        <div className={`${card} lg:col-span-3`}>
          <span className={cardTitle}>{a.cTypes}</span>
          <div className="mt-3 flex items-center gap-4 lg:gap-6">
            <Donut parts={types.map(([v, c]) => [v, c] as [number, string])} anim={anim} size={84} />
            <ul className="flex-1 space-y-1.5 lg:space-y-0 lg:flex lg:flex-wrap lg:gap-x-10 lg:gap-y-2 text-xs text-slate-300 min-w-0">
              {types.map(([v, c, l], i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: c }} />
                  <span className="truncate">{l}</span>
                  <span className="ml-auto lg:ml-1 tabular-nums font-semibold text-white">{n(v)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function CarrierView({ a, n, anim }: ViewProps) {
  const kpis: [string, string, string][] = [
    [a.cTotal, n(1284).toLocaleString("en-US").replace(/,/g, " "), C.loading],
    [a.cMonth, `${n(96)}`, "#6366f1"],
    [a.cHonoured, `${n(94)}%`, C.ok],
    [a.cNoShow, `${n(3)}%`, C.crit],
    [a.cServed, `${n(7)}`, C.both],
    [a.cTimeAt, mins(n(52)), C.warn],
  ];
  const trend = [152, 168, 174, 161, 183, 96];
  const max = Math.max(...trend);
  const top: [string, number][] = [["Cluj", 412], ["Iași", 268], ["Timișoara", 197], ["Brașov", 140], ["Arad", 88]];
  const drivers: [string, number, number, number, number][] = [["Andrei P.", 64, 61, 2, 1], ["Mihai D.", 58, 55, 1, 2], ["Ion S.", 41, 40, 1, 0]];
  const completion = 91;
  const R = 15.9155, CIRC = 2 * Math.PI * R;
  return (
    <div className="flex flex-col gap-3 lg:gap-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 lg:gap-3">
        {kpis.map(([l, v, c], i) => <Tile key={i} label={l} value={v} dot={c} />)}
      </div>
      <div className="grid gap-3 lg:gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className={card}>
          <span className={cardTitle}>{a.cTrend}</span>
          <div className="mt-3 flex h-24 lg:h-28 items-end gap-2">
            {trend.map((v, i) => (
              <span key={i} className="flex-1 rounded-t-md" style={{ height: `${Math.max(4, (v / max) * 100 * anim)}%`, background: i === trend.length - 1 ? `${C.cyan}80` : C.cyan }} />
            ))}
          </div>
        </div>
        <div className={`${card} flex items-center gap-4`}>
          <div className="relative shrink-0">
            <svg viewBox="0 0 36 36" width={88} height={88} className="-rotate-90">
              <circle cx="18" cy="18" r={R} fill="none" stroke="#334155" strokeWidth="3.5" />
              <circle cx="18" cy="18" r={R} fill="none" stroke={C.ok} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${(completion / 100) * anim * CIRC} ${CIRC}`} />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-white tabular-nums">{n(completion)}%</span>
          </div>
          <div className="min-w-0">
            <span className={cardTitle}>{a.cCompletion}</span>
            <ul className="mt-2 space-y-1 text-xs text-slate-300">
              <li className="flex gap-2"><span className="text-emerald-300 font-semibold tabular-nums">{n(87)}</span> {a.kCompleted}</li>
              <li className="flex gap-2"><span className="text-red-300 font-semibold tabular-nums">{n(6)}</span> {a.kCancelled}</li>
              <li className="flex gap-2"><span className="text-orange-300 font-semibold tabular-nums">{n(3)}</span> {a.cNoShows}</li>
            </ul>
          </div>
        </div>
        <div className={`${card} hidden sm:block sm:col-span-2 lg:col-span-1`}>
          <span className={cardTitle}>{a.cTop}</span>
          <ul className="mt-2 space-y-1.5">
            {top.map(([w, v]) => (
              <li key={w} className="flex items-center gap-2 text-xs">
                <span className="w-20 shrink-0 truncate text-slate-300">{w}</span>
                <span className="flex-1 h-1.5 rounded-full bg-slate-700 overflow-hidden"><span className="block h-full rounded-full bg-blue-500" style={{ width: `${(v / top[0][1]) * 100 * anim}%` }} /></span>
                <span className="w-8 text-right tabular-nums text-slate-300">{n(v)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className={card}>
        <span className={cardTitle}>{a.cDrivers}</span>
        <table className="mt-2 w-full text-[11px] lg:text-xs tabular-nums">
          <thead>
            <tr className="text-slate-500">
              <th className="py-1 text-left font-medium">{a.cDriver}</th>
              <th className="py-1 px-1 text-right font-medium">{a.cTrips}</th>
              <th className="py-1 px-1 text-right font-medium">{a.kCompleted}</th>
              <th className="py-1 px-1 text-right font-medium">{a.kCancelled}</th>
              <th className="py-1 pl-1 text-right font-medium">{a.cNoShows}</th>
            </tr>
          </thead>
          <tbody>
            {drivers.map(([d, trips, done, canc, ns]) => (
              <tr key={d} className="border-t border-slate-700/60">
                <td className="py-1.5 font-semibold text-slate-200 whitespace-nowrap">{d}</td>
                <td className="py-1.5 px-1 text-right text-white">{n(trips)}</td>
                <td className="py-1.5 px-1 text-right text-emerald-300">{n(done)}</td>
                <td className="py-1.5 px-1 text-right text-red-300">{n(canc)}</td>
                <td className="py-1.5 pl-1 text-right text-orange-300">{n(ns)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
