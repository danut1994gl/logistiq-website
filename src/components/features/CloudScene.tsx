"use client";

import { useEffect, useRef, useState } from "react";
import type { Translations } from "@/lib/i18n/translations";
import { LogistiqCloud } from "./LogistiqCloud";

// Cloud - No Equipment (feature 9): logistiq.cloud in the middle with the
// Logistiq mark, FOUR named warehouses hanging off it, and driver phones that
// appear at random spots around a warehouse, run through a check-in and leave —
// the way real traffic actually arrives.
//
// Grounded in the reality audit: there is no on-prem component anywhere — a
// warehouse is onboarded through a web form and its check-in link is live, so
// the only thing on site is a browser and the driver's phone.
//
// The phones are a client player because the brief is genuine randomness (random
// spot, random timing, random warehouse), which CSS delays can only fake. The
// cloud's breathing and the warehouse<->cloud packets stay pure CSS.
// SSR renders zero phones, so there is nothing to mismatch on hydration.
//
// Every warehouse also has a QRGo Self tablet on its office counter, linked to it for good
// (warehouse 2 has two), where a driver without a usable phone checks in. The player runs
// check-ins on them too, at random, through the same three states; between check-ins a
// tablet shows the QR code it waits with. SSR renders every tablet waiting (owner,
// 2026-11-28). The cabling pill stays true: a tablet works over Wi-Fi.

const CX = 600, CY = 330;          // cloud centre — everything is measured from here

const NODES = [
  { x: 170, y: 150, n: 1 },
  { x: 1030, y: 150, n: 2 },
  { x: 170, y: 560, n: 3 },
  { x: 1030, y: 560, n: 4 },
];

// Spots a phone can pop up in, held well off the warehouse so the link between
// them is readable. |dx| stays <= 150: the warehouses sit at x=170/1030 in a
// 1200-wide viewBox, so anything further would clip a phone off the canvas.
// (No slot directly above: that one lands under warehouse 1's "Browser only" badge.)
const SLOTS = [
  { dx: -150, dy: -10 }, { dx: 150, dy: -10 },
  { dx: -142, dy: -88 }, { dx: 142, dy: -88 },
  { dx: -142, dy: 92 }, { dx: 142, dy: 92 },
];

// The warehouse card's half-extents — the link stops here rather than at the
// centre, so it never runs underneath the card.
const WH_HW = 86, WH_HH = 52;

// Where a link from (fx,fy) meets the warehouse box: scale the ray from the
// centre until it hits the nearer pair of edges.
function edgePoint(fx: number, fy: number, n: { x: number; y: number }) {
  const dx = fx - n.x, dy = fy - n.y;
  const t = Math.min(WH_HW / Math.abs(dx || 1e-6), WH_HH / Math.abs(dy || 1e-6));
  return { x: n.x + dx * t, y: n.y + dy * t };
}

type Phone = { id: number; w: number; slot: number; state: 0 | 1 | 2; leaving?: boolean; driver?: boolean };

// The QRGo Self tablets: under their warehouse, their link running beside the warehouse's
// name (x clear of it), clear of every phone slot. Warehouse 2 has two.
const TABLETS = [
  { w: 0, x: 250 },
  { w: 1, x: 950 },
  { w: 1, x: 1110 },
  { w: 2, x: 250 },
  { w: 3, x: 950 },
];
const TAB_DY = 130; // a tablet's centre below its warehouse's (the lower ones' names stay inside the frame)
const TAB_HW = 34, TAB_HH = 23;
// -1: waiting with its QR code; 0..2: a check-in's states, as a phone's
type TabletState = -1 | 0 | 1 | 2;

const DocIc = <><rect x="4" y="2.5" width="16" height="19" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>;
const HourIc = <path d="M6 2h12M6 22h12M7 2v3l5 5 5-5V2M7 22v-3l5-5 5 5v3" />;
const SeenIc = <path d="M1 13l4 4L14 7M10 15l1.5 1.5L21 7" />;
const QrIc = <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2" />;
const STATE = [
  { ic: DocIc, col: "#60a5fa" },   // filling the check-in in
  { ic: HourIc, col: "#f59e0b" },  // waiting for the operator
  { ic: SeenIc, col: "#22c55e" },  // seen
];

function Warehouse({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-86} y={-52} width={172} height={104} rx={9} fill="#1b2532" stroke="#334155" strokeWidth="1.5" />
      {/* browser chrome — the only "equipment" a warehouse needs */}
      <rect x={-86} y={-52} width={172} height={22} rx={9} fill="#243040" />
      <rect x={-86} y={-41} width={172} height={11} fill="#243040" />
      {[-74, -63, -52].map((cx, i) => (
        <circle key={i} cx={cx} cy={-41} r={3} fill={["#ef4444", "#f59e0b", "#22c55e"][i]} />
      ))}
      <rect x={-38} y={-47} width={120} height={11} rx={5.5} fill="#1b2532" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(0 ${-16 + i * 20})`}>
          <rect x={-72} y={-7.5} width={144} height={15} rx={4} fill="#141d28" />
          <circle cx={-61} cy={0} r={3.6} fill={["#6a9e7e", "#c07070", "#8e7ab8"][i]} />
          <rect x={-52} y={-2.5} width={46} height={5} rx={2.5} fill="#334155" />
          <rect x={28} y={-2.5} width={36} height={5} rx={2.5} fill="#2a3644" />
        </g>
      ))}
      <text x={0} y={72} textAnchor="middle" fill="#cbd5e1" style={{ fontSize: 17, fontWeight: 600 }}>{label}</text>
    </g>
  );
}

// A QRGo Self tablet on its warehouse's counter, linked to it for good: the tablet on its
// stand, the check-in on its screen (or its QR code while it waits), and its name.
function SelfTablet({ i, state, label }: { i: number; state: TabletState; label: string }) {
  const t = TABLETS[i], n = NODES[t.w];
  const y = n.y + TAB_DY;
  const top = n.y + WH_HH;
  const st = state < 0 ? { ic: QrIc, col: "#7dd3fc" } : STATE[state];
  return (
    <g>
      <line x1={t.x} y1={y - TAB_HH} x2={t.x} y2={top} stroke="#3b82f6" strokeOpacity="0.7" strokeWidth="2" />
      <circle cx={t.x} cy={top} r={3.4} fill="#3b82f6" />
      <circle className="cl9-ppkt" cx={t.x} cy={y - TAB_HH} r={3.4} fill="#38bdf8"
        style={{ ["--dx" as string]: "0px", ["--dy" as string]: `${top - (y - TAB_HH)}px`, animationDelay: `${i * 0.35}s` }} />
      <g transform={`translate(${t.x} ${y})`}>
        <rect x={-7} y={TAB_HH - 1} width={14} height={8} fill="#475569" />
        <rect x={-16} y={TAB_HH + 6} width={32} height={3.5} rx={1.75} fill="#475569" />
        <rect x={-TAB_HW} y={-TAB_HH} width={TAB_HW * 2} height={TAB_HH * 2} rx={6} fill="#0f1720" stroke="#475569" strokeWidth="1.4" />
        <rect x={-TAB_HW + 5} y={-TAB_HH + 5} width={TAB_HW * 2 - 10} height={TAB_HH * 2 - 10} rx={3} fill="#141d28" />
        {/* scaled about its own centre as it swaps (the phones' icons scale from the canvas's corner) */}
        <g key={state} className="cl9-icon" style={{ color: st.col, transformBox: "fill-box", transformOrigin: "center" }}>
          <svg x={-10} y={-10} width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{st.ic}</svg>
        </g>
        <text x={0} y={TAB_HH + 26} textAnchor="middle" fill="#93c5fd" style={{ fontSize: 12.5, fontWeight: 600 }}>{label}</text>
      </g>
    </g>
  );
}

// A driver's phone at one spot: a link back to its warehouse carrying a packet
// each way, and one of three check-in states on screen.
function DriverPhone({ p, label }: { p: Phone; label?: string }) {
  const n = NODES[p.w], s = SLOTS[p.slot];
  const x = n.x + s.dx, y = n.y + s.dy;
  const e = edgePoint(x, y, n);
  const st = STATE[p.state];
  return (
    <g className={`cl9-phone${p.leaving ? " cl9-out" : ""}`}>
      {/* phone <-> warehouse, both directions — stopping at the card's edge */}
      <line x1={x} y1={y} x2={e.x} y2={e.y} stroke="#334155" strokeWidth="1.4" strokeDasharray="3 4" />
      <circle className="cl9-ppkt" cx={x} cy={y} r={3.4} fill="#38bdf8"
        style={{ ["--dx" as string]: `${e.x - x}px`, ["--dy" as string]: `${e.y - y}px` }} />
      <circle className="cl9-ppkt" cx={e.x} cy={e.y} r={3.4} fill="#22c55e"
        style={{ ["--dx" as string]: `${x - e.x}px`, ["--dy" as string]: `${y - e.y}px`, animationDelay: "0.9s" }} />

      <g transform={`translate(${x} ${y})`}>
        {/* only this moves as the phone comes and goes; the link above only fades (globals.css) */}
        <g className="cl9-phone-body">
        <rect x={-17} y={-29} width={34} height={58} rx={6} fill="#0f1720" stroke="#475569" strokeWidth="1.4" />
        <rect x={-4} y={-26} width={8} height={2.4} rx={1.2} fill="#475569" />
        <rect x={-13} y={-21} width={26} height={42} rx={3} fill="#141d28" />
        {/* the state icon — swapped by the player, cross-faded by key */}
        <g key={p.state} className="cl9-icon" transform="translate(0 -4)" style={{ color: st.col }}>
          <svg x={-9} y={-9} width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{st.ic}</svg>
        </g>
        <rect x={-9} y={12} width={18} height={2.6} rx={1.3} fill="#334155" />
        {label && <text x={0} y={44} textAnchor="middle" fill="#64748b" style={{ fontSize: 11, fontWeight: 600 }}>{label}</text>}
        </g>
      </g>
    </g>
  );
}

export function CloudScene({ t }: { t: Translations }) {
  const f = t.f9Page;
  const [phones, setPhones] = useState<Phone[]>([]);
  const [tablets, setTablets] = useState<TabletState[]>(() => TABLETS.map(() => -1 as TabletState));
  const rootRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Static frame: one phone per warehouse, caught mid-flow. Set here rather
      // than in the initial state because matchMedia does not exist during SSR —
      // same pattern as NotificationsScene/SelfCheckScene. It runs once and then
      // the effect returns, so there are no cascading renders to worry about.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhones(NODES.map((_, w) => ({ id: w, w, slot: w % SLOTS.length, state: (w % 3) as 0 | 1 | 2, driver: w === 0 })));
      setTablets([2, -1, 0, 1, -1]);
      return;
    }
    let cancelled = false, visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.15 });
    if (rootRef.current) io.observe(rootRef.current);

    // Spawn a phone at a random free spot; step it doc -> hourglass -> seen; drop
    // it. Each phone owns its own timers, so arrivals and departures never fall
    // into lockstep — which is the whole point of doing this in JS.
    const spawn = () => {
      if (cancelled || !visible) return;
      setPhones((cur) => {
        if (cur.length >= 5) return cur;
        const w = Math.floor(Math.random() * NODES.length);
        const taken = new Set(cur.filter((p) => p.w === w).map((p) => p.slot));
        const free = SLOTS.map((_, i) => i).filter((i) => !taken.has(i));
        if (!free.length) return cur;
        const slot = free[Math.floor(Math.random() * free.length)];
        const id = idRef.current++;
        const step = (state: 1 | 2) =>
          setTimeout(() => { if (!cancelled) setPhones((c) => c.map((p) => (p.id === id ? { ...p, state } : p))); },
                     state === 1 ? 1100 : 2300);
        step(1); step(2);
        // flag it first so CSS can fade it out, THEN unmount — React would rip it
        // out mid-frame otherwise and the phone would just blink off
        setTimeout(() => { if (!cancelled) setPhones((c) => c.map((p) => (p.id === id ? { ...p, leaving: true } : p))); }, 3400);
        setTimeout(() => { if (!cancelled) setPhones((c) => c.filter((p) => p.id !== id)); }, 3900);
        // Exactly one live phone carries the "Driver phone" label. It is chosen at
        // spawn, so the label fades IN with that phone and OUT with it — never
        // hopping onto a phone that is already on screen.
        const driver = !cur.some((p) => p.driver);
        return [...cur, { id, w, slot, state: 0, driver }];
      });
    };
    const tick = () => {
      if (cancelled) return;
      spawn();
      setTimeout(tick, 500 + Math.random() * 900);
    };
    const to = setTimeout(tick, 400);

    // A check-in at a QRGo Self tablet: a waiting one, at random, through the same three
    // states as a phone, then back to waiting.
    const setTab = (i: number, st: TabletState) => setTablets((c) => c.map((v, j) => (j === i ? st : v)));
    const kiosk = () => {
      if (cancelled) return;
      if (visible) {
        setTablets((cur) => {
          const idle = cur.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0);
          if (!idle.length) return cur;
          const i = idle[Math.floor(Math.random() * idle.length)];
          setTimeout(() => { if (!cancelled) setTab(i, 1); }, 1300);
          setTimeout(() => { if (!cancelled) setTab(i, 2); }, 2600);
          setTimeout(() => { if (!cancelled) setTab(i, -1); }, 4000);
          return cur.map((v, j) => (j === i ? 0 : v));
        });
      }
      setTimeout(kiosk, 900 + Math.random() * 1600);
    };
    const kt = setTimeout(kiosk, 700);
    return () => { cancelled = true; clearTimeout(to); clearTimeout(kt); io.disconnect(); };
  }, []);

  return (
    <div ref={rootRef} className="@container absolute inset-0 p-[2cqw] select-none" aria-hidden="true">
      <svg viewBox="0 0 1200 760" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id="cl9-glow">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={CX} cy={CY} r={250} fill="url(#cl9-glow)" />

        {/* warehouse <-> cloud links, with a packet each way */}
        {NODES.map((n, i) => {
          const dx = CX - n.x, dy = CY - n.y;
          return (
            <g key={i}>
              <line x1={n.x} y1={n.y} x2={CX} y2={CY} stroke="#334155" strokeWidth="2" strokeDasharray="6 7" />
              <circle className="cl9-pkt" cx={n.x} cy={n.y} r={6} fill="#38bdf8"
                style={{ ["--dx" as string]: `${dx}px`, ["--dy" as string]: `${dy}px`, animationDelay: `${i * 0.5}s` }} />
              <circle className="cl9-pkt" cx={CX} cy={CY} r={6} fill="#22c55e"
                style={{ ["--dx" as string]: `${-dx}px`, ["--dy" as string]: `${-dy}px`, animationDelay: `${i * 0.5 + 1.2}s` }} />
            </g>
          );
        })}

        {TABLETS.map((_, i) => <SelfTablet key={`t${i}`} i={i} state={tablets[i]} label={f.uiSelf} />)}
        {NODES.map((n, i) => <Warehouse key={i} x={n.x} y={n.y} label={`${f.uiWarehouse} ${n.n}`} />)}
        {phones.map((p) => <DriverPhone key={p.id} p={p} label={p.driver ? f.uiDriver : undefined} />)}

        {/* The shared logistiq.cloud mark (same drawing as f15/f16). The translate
            lives on the OUTER g and the breathing animation on the inner one: a CSS
            `transform` REPLACES an element's SVG transform attribute, so putting
            .cl9-breathe on the translated g would drop the translate and fling the
            cloud into the corner. (It did exactly that once.) */}
        <g transform={`translate(${CX} ${CY})`}>
          <g className="cl9-breathe">
            <LogistiqCloud id="cl9" />
          </g>
        </g>

        {/* Live sync sits under the cloud — inside, the lower lobes crowd it */}
        <g transform={`translate(${CX} ${CY + 118})`}>
          <rect x={-62} y={-14} width={124} height={28} rx={14} fill="#1b2532" stroke="#3b82f6" strokeOpacity="0.45" />
          <circle className="cl9-live" cx={-44} cy={0} r={4.5} fill="#4ade80" />
          <text x={10} y={5} textAnchor="middle" fill="#93c5fd" style={{ fontSize: 14, fontWeight: 600 }}>{f.uiRealtime}</text>
        </g>

        {/* both-directions caption, on the link with room for it */}
        <g transform="translate(370 236)">
          <rect x={-60} y={-14} width={120} height={28} rx={14} fill="#0f1720" fillOpacity="0.92" stroke="#334155" />
          <text x={0} y={5} textAnchor="middle" fill="#7dd3fc" style={{ fontSize: 13.5, fontWeight: 600 }}>{f.uiSync}</text>
        </g>

        {/* browser-only badge over the first warehouse */}
        <g transform="translate(170 40)">
          <rect x={-56} y={-14} width={112} height={28} rx={14} fill="#22c55e" fillOpacity="0.14" stroke="#22c55e" strokeOpacity="0.5" />
          <text x={0} y={5} textAnchor="middle" fill="#4ade80" style={{ fontSize: 13.5, fontWeight: 600 }}>{f.uiBrowser}</text>
        </g>

        {/* what you do NOT need: stacked in the middle, under Live sync (owner, 2026-11-28;
            until then one row along the bottom, between the lower warehouses' tablets) */}
        <g transform={`translate(${CX} ${CY + 232})`}>
          {[f.uiNoServer, f.uiNoInstall, f.uiNoHardware].map((label, i) => {
            const w = 196, h = 36, gap = 10;
            const x = -w / 2, y = i * (h + gap);
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                <rect x={0} y={-18} width={w} height={36} rx={18} fill="#1b2532" stroke="#3f4a5a" />
                <g stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round">
                  <line x1={22} y1={-6} x2={34} y2={6} /><line x1={34} y1={-6} x2={22} y2={6} />
                </g>
                <text x={48} y={5} fill="#cbd5e1" style={{ fontSize: 14.5, fontWeight: 600 }}>{label}</text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
