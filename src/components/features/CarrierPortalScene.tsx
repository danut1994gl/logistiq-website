"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Translations } from "@/lib/i18n/translations";
import type { Locale } from "@/lib/i18n/config";
import { DRIVER_POOLS } from "./driverPools";

// Carrier Portal (feature 18) — one booking, seen by its three people.
//
// Rebuilt from the product (Logistiq origin/main, 2026-11-29):
//   - the carrier portal's "New Booking" window, step 2 (apps/dashboard/components/carrier-bookings/
//     CreateCarrierBookingModal.tsx): the three-dot step indicator, the department and the day, then
//     "Select Time Slot" as a grid of slot buttons, each with the compact CapacityBar and an
//     `available/total` counter; a full slot is disabled;
//   - the booking it creates, which always comes in as `scheduled` (app/dashboard/carrier-bookings/
//     actions.ts, createCarrierBooking) and carries its 7-character code with a copy button
//     (components/bookings/BookingCodeChip.tsx; 7KM 4XPQ is the example the database never mints);
//   - the warehouse's Bookings, where the team confirms or rejects it (bookings.confirmBooking /
//     rejectBooking); confirming moves it to `confirmed` on both sides;
//   - QRGo Web's lookup, „Booking code or order number”, which finds the booking by the code alone
//     (apps/driver/messages, lookup.* and bookingFound; the plate field says it is not needed with the code). Romanian quotes it formally, as qrgo.ro says it.
//
// Deliberately NOT drawn, because the product does not do it: a carrier confirming its own booking,
// a booking that skips the warehouse's confirmation, a driver booking a slot, a code sent to the
// driver by the platform (the carrier passes it on), or a carrier creating an API key.
//
// The booking's chat (components/bookings/chat/BookingChatTab.tsx, in the carrier's booking window and
// in the warehouse's Bookings) carries one message each way.
//
// The loop: pick a free slot → "Scheduled" with its code → the warehouse confirms → the driver finds
// it by the code. The server render is the first frame (no clock, no storage); under
// prefers-reduced-motion the last frame is painted once and nothing moves. aria-hidden decorative.

/** 0 slot grid · 1 slot picked · 2 booked, Scheduled · 3 warehouse confirms · 4 driver finds it */
type Phase = 0 | 1 | 2 | 3 | 4;
const DWELL: Record<Phase, number> = { 0: 1500, 1: 1700, 2: 2300, 3: 2300, 4: 3400 };

const COMPANY = "Trans Demo";
const REF = "TD-2412";
const CODE = "7KM 4XPQ";
const TOTAL = 3;
// The picker's grid: start, end, places left (of TOTAL). Index PICK is the one the carrier takes.
const SLOTS: [string, string, number][] = [
  ["06:00", "07:00", 0], ["07:00", "08:00", 1], ["08:00", "09:00", 3], ["09:00", "10:00", 2],
  ["10:00", "11:00", 0], ["11:00", "12:00", 2], ["12:00", "13:00", 3], ["13:00", "14:00", 1],
  // a third row, from `sm` up only (a phone stage shows the first two)
  ["14:00", "15:00", 3], ["15:00", "16:00", 2], ["16:00", "17:00", 3], ["17:00", "18:00", 1],
];
const PICK = 3;
// Two bookings already in the warehouse's day, above the new one (fictional companies).
const EARLIER: { slot: string; ref: string; company: string; confirmed: boolean }[] = [
  { slot: "07:00—08:00", ref: "NC-0917", company: "Nord Cargo", confirmed: true },
  { slot: "08:00—09:00", ref: "VT-3305", company: "Via Trans", confirmed: false },
];

const CALENDAR = <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></>;
const CAL_CHECK = <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18M9.4 15l1.9 1.9L15 13.2" /></>;
const CIRCLE_CHECK = <><circle cx="12" cy="12" r="9" /><path d="M8.4 12.2l2.5 2.5 4.7-4.9" /></>;
const CHECK = <path d="M4 12.5l5 5L20 6.5" />;
const COPY = <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h8" /></>;
const KEY = <><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M17 6l3 3M15 8l2 2" /></>;
const BUILDING = <><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M8 7h.01M12 7h.01M16 7h.01M8 11h.01M12 11h.01M16 11h.01M10 21v-4h4v4" /></>;
const CLOCK = <><circle cx="12" cy="12" r="9" /><path d="M12 7v5.2l3.2 1.9" /></>;
const LAYERS = <><path d="M12 3 3 7.5l9 4.5 9-4.5L12 3z" /><path d="M3 12l9 4.5 9-4.5" /><path d="M3 16.5 12 21l9-4.5" /></>;
const USER = <><circle cx="12" cy="8" r="3.4" /><path d="M5 21a7 7 0 0 1 14 0" /></>;
const TRUCK = <><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></>;
const PHONE = <><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M11 18.5h2" /></>;

// Two scales: a phone stage stacks the panels and needs larger relative type; from `sm` up the
// three panels sit side by side. Sizes are container units, so the scene scales with its stage.
const TX = {
  xs: "text-[2.5cqw] sm:text-[1.2cqw]",
  sm: "text-[2.8cqw] sm:text-[1.4cqw]",
  md: "text-[3.2cqw] sm:text-[1.6cqw]",
  lg: "text-[3.8cqw] sm:text-[2cqw]",
  code: "text-[4.2cqw] sm:text-[2.3cqw]",
};
const IC = { sm: "w-[2.8cqw] h-[2.8cqw] sm:w-[1.35cqw] sm:h-[1.35cqw]", md: "w-[3.4cqw] h-[3.4cqw] sm:w-[1.7cqw] sm:h-[1.7cqw]" };
const PANEL = "rounded-[2.4cqw] sm:rounded-[1.2cqw] border border-slate-700/70 bg-slate-900/75 overflow-hidden flex flex-col min-h-0";
const BAR = "flex items-center gap-[1.6cqw] sm:gap-[0.8cqw] px-[2.6cqw] sm:px-[1.3cqw] py-[1.8cqw] sm:py-[0.85cqw] border-b border-slate-700/70 bg-slate-800/60 shrink-0";

function Icon({ d, className }: { d: ReactNode; className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {d}
    </svg>
  );
}

function StatusChip({ confirmed, label }: { confirmed: boolean; label: string }) {
  // The dashboard's dark badges: scheduled blue with calendar-check, confirmed green with circle-check.
  return (
    <span className={`inline-flex items-center gap-[1cqw] sm:gap-[0.45cqw] rounded-full px-[1.8cqw] sm:px-[0.85cqw] py-[0.7cqw] sm:py-[0.3cqw] font-semibold whitespace-nowrap transition-colors duration-500 ${TX.xs} ${confirmed ? "bg-green-900/30 text-green-400" : "bg-blue-900/30 text-blue-400"}`}>
      <Icon d={confirmed ? CIRCLE_CHECK : CAL_CHECK} className={IC.sm} />
      {label}
    </span>
  );
}

// The compact CapacityBar: one segment per place, filled green → amber → red as the slot fills.
function Capacity({ left }: { left: number }) {
  const used = TOTAL - left;
  const seg = used >= TOTAL ? "bg-red-500" : used / TOTAL >= 0.4 ? "bg-amber-400" : "bg-green-400";
  const num = left <= 0 ? "text-red-400" : left <= TOTAL * 0.5 ? "text-amber-400" : "text-green-400";
  return (
    <>
      <span className="flex gap-[0.5cqw] sm:gap-[0.2cqw] h-[1cqw] sm:h-[0.45cqw] w-full mt-[0.8cqw] sm:mt-[0.35cqw]">
        {Array.from({ length: TOTAL }).map((_, i) => (
          <span key={i} className={`flex-1 rounded-full ${i < used ? seg : "bg-slate-600/60"}`} />
        ))}
      </span>
      <span className={`block font-semibold tabular-nums mt-[0.5cqw] sm:mt-[0.2cqw] ${TX.xs} ${num}`}>{left}/{TOTAL}</span>
    </>
  );
}

export function CarrierPortalScene({ t, locale }: { t: Translations; locale: Locale }) {
  const f = t.f18Page;
  const driver = DRIVER_POOLS[locale][0];
  const [phase, setPhase] = useState<Phase>(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // reduced motion: the end of the loop as one static frame — booked, confirmed, found.
    // (set from a task, not the effect body, so the first paint stays the server's frame)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const still = setTimeout(() => setPhase(4), 0);
      return () => clearTimeout(still);
    }
    let cancelled = false, visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.15 });
    if (rootRef.current) io.observe(rootRef.current);
    let p: Phase = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (cancelled) return;
      // off screen: hold the frame and look again shortly
      if (!visible) { timer = setTimeout(tick, 300); return; }
      p = ((p + 1) % 5) as Phase;
      setPhase(p);
      timer = setTimeout(tick, DWELL[p]);
    };
    timer = setTimeout(tick, DWELL[0]);
    return () => { cancelled = true; clearTimeout(timer); io.disconnect(); };
  }, []);

  const booked = phase >= 2;
  const confirmed = phase >= 3;
  const found = phase >= 4;

  return (
    <div
      ref={rootRef}
      data-phase={phase}
      className="@container absolute inset-0 p-[3cqw] sm:p-[2cqw] text-slate-200 select-none"
      aria-hidden="true"
    >
      <div className="w-full h-full flex flex-col sm:flex-row gap-[2.4cqw] sm:gap-[1.6cqw]">
        {/* ── the carrier portal ─────────────────────────────────────────── */}
        <div className={`${PANEL} flex-[1.25] sm:flex-[1.45]`}>
          <div className={BAR}>
            <span className="w-[4.6cqw] h-[4.6cqw] sm:w-[2.3cqw] sm:h-[2.3cqw] rounded-[1cqw] sm:rounded-[0.5cqw] bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
              <Icon d={TRUCK} className={IC.md} />
            </span>
            <span className={`font-bold text-white truncate ${TX.md}`}>{f.uiPortal}</span>
            <span className={`ml-auto text-slate-400 truncate ${TX.sm}`}>{COMPANY}</span>
          </div>

          <div className="relative flex-1 min-h-0">
            {/* step 2 of New Booking: department, day, then the slot grid */}
            <div className={`absolute inset-0 flex flex-col gap-[1.8cqw] sm:gap-[0.9cqw] p-[2.6cqw] sm:p-[1.3cqw] transition-opacity duration-500 ${booked ? "opacity-0" : "opacity-100"}`}>
              <div className="flex items-center gap-[1.4cqw] sm:gap-[0.7cqw]">
                <Icon d={CALENDAR} className={`${IC.md} text-blue-400`} />
                <span className={`font-bold text-white ${TX.md}`}>{f.uiNewBooking}</span>
                {/* the window's three-step indicator: the warehouse done, the slot current */}
                <span className="ml-auto flex items-center gap-[0.8cqw] sm:gap-[0.4cqw]">
                  {[1, 2, 3].map((n) => (
                    <span key={n} className={`w-[3.6cqw] h-[3.6cqw] sm:w-[1.6cqw] sm:h-[1.6cqw] rounded-full flex items-center justify-center font-semibold ${TX.xs} ${n === 1 ? "bg-green-500 text-white" : n === 2 ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-400"}`}>
                      {n}
                    </span>
                  ))}
                </span>
              </div>
              <div className={`flex items-center gap-[1.2cqw] sm:gap-[0.6cqw] text-slate-300 ${TX.sm}`}>
                <Icon d={BUILDING} className={`${IC.sm} text-slate-500`} />
                <span className="truncate">{f.uiWarehouseName}</span>
              </div>
              <div className="flex gap-[1.4cqw] sm:gap-[0.7cqw]">
                {[{ d: LAYERS, v: f.uiDept }, { d: CALENDAR, v: f.uiDay }].map((x) => (
                  <span key={x.v} className={`flex-1 min-w-0 inline-flex items-center gap-[1cqw] sm:gap-[0.5cqw] rounded-[1.2cqw] sm:rounded-[0.55cqw] border border-slate-600 bg-slate-800 px-[1.6cqw] sm:px-[0.8cqw] py-[1cqw] sm:py-[0.45cqw] text-slate-200 ${TX.sm}`}>
                    <Icon d={x.d} className={`${IC.sm} text-blue-500`} />
                    <span className="truncate">{x.v}</span>
                  </span>
                ))}
              </div>
              <div className={`flex items-center gap-[1cqw] sm:gap-[0.5cqw] font-medium text-slate-300 ${TX.sm}`}>
                <Icon d={CLOCK} className={`${IC.sm} text-slate-500`} />
                {f.uiSelectSlot}
              </div>
              <div className="grid grid-cols-4 gap-[1.2cqw] sm:gap-[0.6cqw]">
                {SLOTS.map(([start, end, left], i) => {
                  const picked = phase === 1 && i === PICK;
                  const full = left <= 0;
                  return (
                    <span
                      key={start}
                      className={`relative ${i >= 8 ? "hidden sm:block" : ""} rounded-[1.2cqw] sm:rounded-[0.55cqw] border-2 px-[0.8cqw] sm:px-[0.4cqw] py-[1cqw] sm:py-[0.6cqw] text-center transition-colors duration-300 ${
                        picked ? "border-blue-500 bg-blue-900/25 text-blue-300" : full ? "border-slate-700 bg-slate-800/60 text-slate-500 opacity-50" : "border-slate-700 text-slate-200"
                      }`}
                    >
                      <span className={`block font-mono font-medium whitespace-nowrap ${TX.xs}`}>{start}-{end}</span>
                      <Capacity left={left} />
                    </span>
                  );
                })}
              </div>
              <div className="mt-auto flex justify-end">
                <span className={`rounded-[1.2cqw] sm:rounded-[0.55cqw] px-[2.4cqw] sm:px-[1.2cqw] py-[1cqw] sm:py-[0.45cqw] font-semibold transition-colors duration-300 ${TX.sm} ${phase === 1 ? "bg-blue-600 text-white" : "bg-slate-700/70 text-slate-400"}`}>
                  {f.uiNext}
                </span>
              </div>
            </div>

            {/* the booking it created: its number, its status, its code with the copy button */}
            <div className={`absolute inset-0 flex flex-col gap-[1.8cqw] sm:gap-[0.9cqw] p-[2.6cqw] sm:p-[1.3cqw] transition-opacity duration-500 ${booked ? "opacity-100" : "opacity-0"}`}>
              <div className="flex items-center gap-[1.4cqw] sm:gap-[0.7cqw] flex-wrap">
                <span className={`font-mono font-bold text-white ${TX.lg}`}>{REF}</span>
                <StatusChip confirmed={confirmed} label={confirmed ? f.uiConfirmed : f.uiScheduled} />
              </div>
              <div className="flex flex-col gap-[0.8cqw] sm:gap-[0.35cqw]">
                <span className={`inline-flex items-center gap-[1cqw] sm:gap-[0.45cqw] font-medium uppercase tracking-[0.12em] text-slate-500 ${TX.xs}`}>
                  <Icon d={KEY} className={IC.sm} />
                  {f.uiCode}
                </span>
                <span className={`self-start inline-flex items-center gap-[1.6cqw] sm:gap-[0.8cqw] rounded-[1.2cqw] sm:rounded-[0.55cqw] border px-[1.8cqw] sm:px-[0.9cqw] py-[0.9cqw] sm:py-[0.4cqw] transition-colors duration-500 ${found ? "border-blue-500/70 bg-blue-950/40" : "border-slate-600 bg-slate-800"}`}>
                  <span className={`font-mono font-bold tracking-[0.08em] text-white whitespace-nowrap ${TX.code}`}>{CODE}</span>
                  <Icon d={found ? CHECK : COPY} className={`${IC.md} ${found ? "text-green-400" : "text-blue-400"}`} />
                </span>
              </div>
              <dl className={`grid grid-cols-[auto_1fr] gap-x-[2cqw] sm:gap-x-[1cqw] gap-y-[1cqw] sm:gap-y-[0.5cqw] border-t border-slate-700/70 pt-[1.8cqw] sm:pt-[0.9cqw] ${TX.sm}`}>
                <dt className="text-slate-500"><Icon d={BUILDING} className={IC.sm} /></dt>
                <dd className="text-slate-300 truncate">{f.uiWarehouseName} · {f.uiDept}</dd>
                <dt className="text-slate-500"><Icon d={CLOCK} className={IC.sm} /></dt>
                <dd className="text-slate-300 font-mono truncate">{f.uiDay} · {SLOTS[PICK][0]}—{SLOTS[PICK][1]}</dd>
                <dt className="text-slate-500"><Icon d={USER} className={IC.sm} /></dt>
                <dd className="text-slate-300 truncate">{f.uiDriver}: {driver.name}</dd>
                <dt className="text-slate-500"><Icon d={TRUCK} className={IC.sm} /></dt>
                <dd className="text-slate-300 font-mono truncate">{f.uiTruck}: {driver.plate}</dd>
              </dl>
              {/* the booking's chat: the carrier writes, the warehouse team answers from Bookings */}
              <div className="mt-auto flex flex-col gap-[1cqw] sm:gap-[0.6cqw] border-t border-slate-700/70 pt-[1.6cqw] sm:pt-[0.9cqw]">
                <span className={`font-medium uppercase tracking-[0.12em] text-slate-500 ${TX.xs}`}>{f.uiChat}</span>
                <span className={`self-end max-w-[80%] rounded-[1.6cqw] sm:rounded-[0.8cqw] rounded-br-[0.4cqw] bg-blue-600/80 text-white px-[1.8cqw] sm:px-[0.9cqw] py-[0.9cqw] sm:py-[0.45cqw] leading-snug transition-opacity duration-500 ${TX.xs} ${booked ? "opacity-100" : "opacity-0"}`}>
                  {f.uiMsgCarrier}
                </span>
                <span className={`self-start max-w-[80%] rounded-[1.6cqw] sm:rounded-[0.8cqw] rounded-bl-[0.4cqw] bg-slate-700/80 text-slate-100 px-[1.8cqw] sm:px-[0.9cqw] py-[0.9cqw] sm:py-[0.45cqw] leading-snug transition-opacity duration-500 ${TX.xs} ${confirmed ? "opacity-100" : "opacity-0"}`}>
                  {f.uiMsgWarehouse}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── the two other sides of the same booking ────────────────────── */}
        <div className="flex-1 min-h-0 flex flex-row sm:flex-col gap-[2.4cqw] sm:gap-[1.6cqw]">
          {/* the warehouse's Bookings: the request waits for the team */}
          <div className={`${PANEL} flex-1`}>
            <div className={BAR}>
              <Icon d={BUILDING} className={`${IC.md} text-slate-400`} />
              <span className={`font-semibold text-white truncate ${TX.sm}`}>{f.uiWhSide}</span>
              <span className={`ml-auto text-slate-500 truncate hidden sm:inline ${TX.xs}`}>{f.uiWhBookings}</span>
            </div>
            <div className="flex-1 flex flex-col gap-[1.4cqw] sm:gap-[0.7cqw] p-[2.2cqw] sm:p-[1.1cqw] min-h-0">
              {/* the day's earlier bookings, for context (a phone stage has room for the new one only) */}
              {EARLIER.map((b) => (
                <div key={b.ref} className={`hidden sm:flex items-center gap-[0.6cqw] rounded-[0.7cqw] border border-slate-700/70 bg-slate-800/30 px-[0.8cqw] py-[0.5cqw] text-slate-400 ${TX.xs}`}>
                  <span className="font-mono whitespace-nowrap">{b.slot}</span>
                  <span className="font-mono text-slate-300">{b.ref}</span>
                  <span className="truncate">{b.company}</span>
                  <span className="ml-auto"><StatusChip confirmed={b.confirmed} label={b.confirmed ? f.uiConfirmed : f.uiScheduled} /></span>
                </div>
              ))}
              <div className={`flex flex-col gap-[1cqw] sm:gap-[0.45cqw] rounded-[1.4cqw] sm:rounded-[0.7cqw] border p-[1.6cqw] sm:p-[0.8cqw] transition-all duration-500 ${!booked ? "opacity-0 border-transparent" : confirmed ? "opacity-100 border-slate-600 bg-slate-800/70" : "opacity-100 border-blue-500/60 bg-blue-950/30"}`}>
                <span className={`flex items-center gap-[1cqw] sm:gap-[0.5cqw] font-mono text-slate-300 ${TX.xs}`}>
                  {SLOTS[PICK][0]}—{SLOTS[PICK][1]}
                  <span className="text-slate-500">·</span>
                  <span className="text-white font-semibold">{REF}</span>
                </span>
                <span className={`text-slate-400 truncate ${TX.xs}`}>{COMPANY} · {driver.plate}</span>
                <span className="flex items-center gap-[1cqw] sm:gap-[0.5cqw] flex-wrap">
                  <StatusChip confirmed={confirmed} label={confirmed ? f.uiConfirmed : f.uiScheduled} />
                </span>
                {/* Confirm / Reject, pressed once the team decides */}
                <span className={`flex gap-[1cqw] sm:gap-[0.5cqw] transition-opacity duration-500 ${confirmed ? "opacity-0" : "opacity-100"}`}>
                  <span className={`flex-1 text-center rounded-[1cqw] sm:rounded-[0.5cqw] py-[0.8cqw] sm:py-[0.35cqw] font-semibold bg-green-600 text-white ${TX.xs} ${phase === 2 ? "ring-2 ring-green-400/60" : ""}`}>{f.uiConfirm}</span>
                  <span className={`flex-1 text-center rounded-[1cqw] sm:rounded-[0.5cqw] py-[0.8cqw] sm:py-[0.35cqw] font-semibold bg-slate-700 text-slate-300 ${TX.xs}`}>{f.uiReject}</span>
                </span>
              </div>
            </div>
          </div>

          {/* the driver, on QRGo Web: the code alone finds the booking */}
          <div className={`${PANEL} flex-1`}>
            <div className={BAR}>
              <Icon d={PHONE} className={`${IC.md} text-slate-400`} />
              <span className={`font-semibold text-white truncate ${TX.sm}`}>{f.uiDriverSide}</span>
              <span className={`ml-auto text-slate-500 hidden sm:inline ${TX.xs}`}>qrgo.ro</span>
            </div>
            <div className="flex-1 flex flex-col gap-[1.2cqw] sm:gap-[0.6cqw] p-[2.2cqw] sm:p-[1.1cqw] bg-[#0b1219] min-h-0">
              <span className={`font-bold text-white ${TX.sm}`}>{f.uiLookupTitle}</span>
              <span className={`text-slate-400 leading-snug ${TX.xs}`}>{f.uiLookup}</span>
              <span className={`rounded-[1cqw] sm:rounded-[0.5cqw] border bg-slate-900 px-[1.4cqw] sm:px-[0.7cqw] py-[0.9cqw] sm:py-[0.4cqw] font-mono font-bold tracking-[0.08em] whitespace-nowrap transition-colors duration-500 ${TX.sm} ${found ? "border-blue-500/70 text-white" : "border-slate-700 text-slate-600"}`}>
                {found ? CODE : "_ _ _  _ _ _ _"}
              </span>
              {/* the plate: needed with an order number, not with the booking code */}
              <span className={`hidden sm:block text-slate-500 leading-snug mt-[0.3cqw] ${TX.xs}`}>{f.uiPlate}</span>
              <span className={`hidden sm:block rounded-[0.5cqw] border border-slate-800 bg-slate-900/60 px-[0.7cqw] py-[0.4cqw] text-slate-600 leading-snug ${TX.xs}`}>{f.uiPlateHint}</span>
              <span className={`flex items-start gap-[0.8cqw] sm:gap-[0.4cqw] font-semibold text-green-400 leading-snug transition-opacity duration-500 ${TX.xs} ${found ? "opacity-100" : "opacity-0"}`}>
                <Icon d={CHECK} className={`${IC.sm} mt-[0.2cqw]`} />
                {f.uiFound}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
