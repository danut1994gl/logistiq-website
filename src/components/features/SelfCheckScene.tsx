"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Translations } from "@/lib/i18n/translations";
import type { Locale } from "@/lib/i18n/config";
import { DRIVER_POOLS } from "./driverPools";
import { TruckArt, TruckDefs } from "./TruckArt";
import { FlagRO, FlagGB, FlagDE, FlagPL, FlagHU, FlagBG, FlagFR, FlagNL } from "@/components/icons/flags";

// QRGo Self (feature 14): the counter tablet as Logistiq's apps/driver-self ships it.
// Left to right on one office counter: a tablet on a stand, locked in the check-in
// app, and the driver's plain feature phone, the whole point of the feature. The
// tablet runs the real flow: "Touch here to check in", the booking found by its
// code, the form filled from it, "Is this your number?", then "Check-in registered"
// with the check-in code in large type; the same code lands on the handset by SMS
// (apps/dashboard/app/api/kiosk/checkin/route.ts, step 6), and later the ramp. No
// printer and no SMS code to type: the product has neither. The window above the
// counter looks onto the yard, so the loop closes where the driver actually goes.
// Client player (7 staged steps, crossfaded tablet screens); a fully-populated
// static frame on reduced-motion. Every word on the glass is the tablet's own
// (kiosk_strings.dart), in the page's language.
//
// The name / truck rows carry no caption: they read from their icon and their
// real value (the driver's own name and plate), which the booking fills in.

// Step machine — one dwell per stage of the story. STATIC is the reduced-motion
// frame and deliberately sorts last, so every `step >= X` reveal below lights up
// for it without a special case; only the handful of "this stage only" states
// (which screen is up, the truck, the spotlight) test it explicitly.
const S = { HOME: 0, LOOKUP: 1, FORM: 2, CONFIRM: 3, DONE: 4, SMS: 5, RAMP: 6, STATIC: 7 } as const;
const DWELL = [2600, 3800, 4000, 3000, 4400, 3000, 3400]; // ≈ 24s loop

// The booking's code as people see it (the dashboard's BookingCodeChip: 7KM 4XPQ, the
// example the database never mints) and the check-in's code (CI-YYMMDD-NNNN, migration
// 173's next_checkin_reference_code), both fixed literals: SSR-deterministic.
const BOOKING_CODE = "7KM 4XPQ";
const CHECKIN_CODE = "CI-261128-0042";

// The number the driver types is locale-matched, like his name and plate: a
// German page must not show a Romanian mobile. Numerals are literals (all are
// from each country's reserved/fictional mobile ranges).
const PHONES: Record<Locale, { flag: typeof FlagRO; dial: string; num: string }> = {
  ro: { flag: FlagRO, dial: "+40", num: "722 145 890" },
  en: { flag: FlagGB, dial: "+44", num: "7700 900145" },
  de: { flag: FlagDE, dial: "+49", num: "151 2345 6789" },
  pl: { flag: FlagPL, dial: "+48", num: "512 345 678" },
  hu: { flag: FlagHU, dial: "+36", num: "20 345 6789" },
  bg: { flag: FlagBG, dial: "+359", num: "87 634 5678" },
  fr: { flag: FlagFR, dial: "+33", num: "6 12 34 56 78" },
  nl: { flag: FlagNL, dial: "+31", num: "6 12345678" },
};

const HDR = "linear-gradient(to right, #2563eb, #1d4ed8)";

const UserIc = <><circle cx="12" cy="8" r="3.4" /><path d="M5 21a7 7 0 0 1 14 0" /></>;
const TruckIc = <><path d="M1 6h13v8H1zM14 9h4l3 3v2h-7z" /><circle cx="5" cy="17" r="1.6" /><circle cx="18" cy="17" r="1.6" /></>;
const PhoneIc = <path d="M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />;
const MailIc = <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2.5 6.5 12 13l9.5-6.5" /></>;
const CheckIc = <path d="M4 12.5l5 5L20 6.5" />;
const HeadsetIc = <><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></>;
const TouchIc = <><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11" /><path d="M12 10.5a1.5 1.5 0 0 1 3 0V12a1.5 1.5 0 0 1 3 0v3a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.5 14a1.5 1.5 0 0 1 2.4-1.8L9 15" /></>;

// the official QRGo mark on a white tile — same treatment as the other scenes
function QLogo({ s }: { s: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/qrgo-icon.svg" alt="" className="rounded-[1.2cqw] bg-white shrink-0" style={{ width: s, height: s, padding: `calc(${s} * 0.1)` }} />
  );
}

function Ic({ d, cls, w = "1.9" }: { d: ReactNode; cls: string; w?: string }) {
  return <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
}

// One reused form row: the icon says what it is, the value proves it. `on` mounts
// the value, which fires its animation exactly once: typed in, or (`filled`) faded in
// as the booking's details land in the form.
function FormRow({ icon, value, on, delay, mono, filled }: { icon: ReactNode; value: string; on: boolean; delay: string; mono?: boolean; filled?: boolean }) {
  return (
    <span className={`rounded-[0.8cqw] border bg-[#0b1219] px-[1.2cqw] py-[0.95cqw] flex items-center gap-[1cqw] min-w-0 transition-colors duration-300 ${on ? "border-slate-600" : "border-slate-700/60"}`}>
      <Ic d={icon} cls="w-[2cqw] h-[2cqw] text-blue-400 shrink-0" />
      {/* the name is the longest value the row ever holds (up to ~14 chars across
          the pools), so it runs a step smaller than the short mono plate */}
      {on
        ? <span className={`${filled ? "qs14-fade" : "qs14-type"} text-slate-100 truncate ${mono ? "font-mono font-bold tracking-wide text-[1.5cqw]" : "font-medium text-[1.4cqw]"}`} style={{ animationDelay: delay }}>{value}</span>
        : <span className="h-[0.9cqw] w-[45%] rounded-full bg-slate-700/70" />}
    </span>
  );
}

// The plain, non-smartphone handset — small LCD, soft keys, D-pad, 12-key pad.
// This is the whole argument of the feature, so it must never read as an iPhone.
function FeaturePhone({ screen, codeLabel, notify, buzzKey }: { screen: "idle" | "code" | "notify"; codeLabel: string; notify: string; buzzKey: number }) {
  const lit = screen !== "idle";
  return (
    <div key={buzzKey} className={`w-[12cqw] shrink-0 rounded-[1.4cqw] p-[0.7cqw] flex flex-col gap-[0.6cqw] bg-gradient-to-b from-slate-600 via-slate-700 to-slate-800 border border-slate-500/60 shadow-2xl ${lit ? "qs14-buzz" : ""}`}>
      {/* earpiece */}
      <span className="w-[3.4cqw] h-[0.45cqw] rounded-full bg-slate-900/80 self-center shrink-0" />
      {/* LCD — backlight comes on when a message lands */}
      <span className={`relative block rounded-[0.5cqw] border border-slate-900 overflow-hidden aspect-[4/3] p-[0.6cqw] transition-colors duration-500 ${lit ? "bg-[#12233a]" : "bg-[#0f1720]"}`}>
        {/* status line */}
        <span className="flex items-center justify-between text-[0.85cqw] text-slate-400 leading-none">
          <svg viewBox="0 0 12 8" className="h-[0.9cqw] w-auto" fill="currentColor"><rect x="0" y="5" width="2" height="3" /><rect x="3.3" y="3.4" width="2" height="4.6" /><rect x="6.6" y="1.7" width="2" height="6.3" /><rect x="9.9" y="0" width="2" height="8" /></svg>
          <svg viewBox="0 0 14 8" className="h-[0.85cqw] w-auto" fill="none"><rect x="0.4" y="0.4" width="11" height="7.2" rx="1" stroke="currentColor" strokeOpacity="0.6" /><rect x="1.6" y="1.6" width="8" height="4.8" fill="currentColor" /><rect x="12" y="2.6" width="1.6" height="2.8" rx="0.6" fill="currentColor" fillOpacity="0.6" /></svg>
        </span>
        {screen === "idle" && (
          <span className="absolute inset-0 flex items-center justify-center text-slate-500 text-[1.6cqw] font-mono tabular-nums">07:41</span>
        )}
        {screen !== "idle" && (
          <span className="absolute inset-x-[0.6cqw] bottom-[0.6cqw] top-[2.2cqw] flex flex-col items-center justify-center gap-[0.4cqw] text-center">
            <Ic d={MailIc} cls="w-[1.6cqw] h-[1.6cqw] text-blue-300" w="2" />
            {screen === "code" ? (
              <>
                <span className="text-[0.95cqw] text-slate-400 leading-none truncate max-w-full">{codeLabel}</span>
                <span className="text-[1.02cqw] font-mono font-bold text-white leading-none whitespace-nowrap">{CHECKIN_CODE}</span>
              </>
            ) : (
              <span className="text-[1.15cqw] font-semibold text-white leading-tight">{notify}</span>
            )}
          </span>
        )}
      </span>
      {/* soft keys + D-pad */}
      <span className="flex items-center justify-between gap-[0.5cqw] shrink-0">
        <span className="w-[2.4cqw] h-[0.9cqw] rounded-[0.4cqw] bg-slate-800 border border-slate-600" />
        <span className="w-[3.4cqw] h-[3.4cqw] rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center">
          <span className="w-[1.4cqw] h-[1.4cqw] rounded-full bg-slate-700 border border-slate-600" />
        </span>
        <span className="w-[2.4cqw] h-[0.9cqw] rounded-[0.4cqw] bg-slate-800 border border-slate-600" />
      </span>
      <span className="flex items-center justify-between gap-[0.5cqw] shrink-0">
        <span className="w-[2.6cqw] h-[1cqw] rounded-[0.4cqw] bg-green-700/80" />
        <span className="w-[2.6cqw] h-[1cqw] rounded-[0.4cqw] bg-red-800/80" />
      </span>
      {/* 12-key pad — the giveaway that this is not a smartphone */}
      <span className="grid grid-cols-3 gap-[0.4cqw] shrink-0">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((k) => (
          <span key={k} className="h-[1.35cqw] rounded-[0.3cqw] bg-slate-800 border border-slate-600/80 text-slate-400 text-[0.8cqw] leading-none flex items-center justify-center font-medium">{k}</span>
        ))}
      </span>
    </div>
  );
}

// Side-view truck for the yard window
// The queue outside uses the SAME truck as the Digital Check-in journey — the
// owner's ask, and one truck across the site beats five. TruckArt draws at
// x 0..251 / y 224..344 in its host's space, so the viewBox lifts it to the origin.
// Its gradients are declared here under our own prefix: the fills resolve against
// the document, so borrowing cj2's would render black on any page without it.
function Truck({ cls }: { cls: string }) {
  return (
    <svg viewBox="0 0 252 122" className={cls}>
      <defs><TruckDefs idPrefix="qs14" /></defs>
      <g transform="translate(0 -223)"><TruckArt idPrefix="qs14" /></g>
    </svg>
  );
}

export function SelfCheckScene({ t, locale }: { t: Translations; locale: Locale }) {
  const f = t.f14Page;
  const driver = DRIVER_POOLS[locale][0];
  const ph = PHONES[locale];
  const Flag = ph.flag;

  const [step, setStep] = useState<number>(S.HOME);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Static frame: the tablet parks on its closing screen (the check-in code in
    // large type) while the handset shows the ramp and the truck stands at it —
    // one frame that still tells the whole story.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setStep(S.STATIC); return; }
    let cancelled = false, visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.15 });
    if (rootRef.current) io.observe(rootRef.current);
    const sleep = (ms: number) => new Promise<void>((res) => { const s = Date.now(); const tick = () => { if (cancelled) return res(); if (visible && Date.now() - s >= ms) return res(); setTimeout(tick, visible ? 90 : 150); }; setTimeout(tick, 90); });
    (async () => {
      let i = 0;
      while (!cancelled) {
        await sleep(DWELL[i]);
        if (cancelled) break;
        i = (i + 1) % DWELL.length;
        setStep(i);
      }
    })();
    return () => { cancelled = true; io.disconnect(); };
  }, []);

  // which tablet screen is up, and what the handset and the yard are doing
  const reduced = step === S.STATIC;
  const screen = reduced ? "done"
    : step === S.HOME ? "home"
    : step === S.LOOKUP ? "lookup"
    : step === S.FORM || step === S.CONFIRM ? "form"
    : step === S.DONE ? "done" : "home";
  const confirmUp = step === S.CONFIRM;
  const phoneScreen: "idle" | "code" | "notify" = step === S.DONE ? "code" : step >= S.SMS ? "notify" : "idle";
  const truckIn = reduced || step === S.RAMP;
  const rampLit = step >= S.SMS;
  // spotlight: the object the story is on stays lit, the rest step back a little
  const lit = (on: boolean) => (reduced || on ? "opacity-100" : "opacity-60");
  const ring = (on: boolean) => (!reduced && on ? "ring-[0.3cqw] ring-blue-500/60 shadow-[0_0_3cqw_rgba(37,99,235,0.35)]" : "ring-0 ring-transparent");

  return (
    <div ref={rootRef} className="@container absolute inset-0 isolate p-[2cqw] flex flex-col gap-[2cqw] text-slate-200 select-none" aria-hidden="true">
      {/* ---- office wall: the QRGo Self lockup + the window onto the yard ---- */}
      <div className="flex items-stretch gap-[2cqw] h-[13cqw] shrink-0">
        <div className="w-[22cqw] shrink-0 rounded-[1.2cqw] border border-slate-700/70 bg-slate-800/60 flex items-center gap-[1.4cqw] px-[1.6cqw]">
          <QLogo s="5cqw" />
          <span className="flex flex-col gap-[0.6cqw] min-w-0">
            <span className="text-white font-bold text-[2.1cqw] truncate">{f.uiKiosk}</span>
            <span className="h-[0.35cqw] w-[6cqw] rounded-full" style={{ background: HDR }} />
          </span>
        </div>

        {/* the yard, seen through the office window: the ramp the SMS names */}
        <div className="relative flex-1 rounded-[1.2cqw] border border-slate-700/70 overflow-hidden bg-gradient-to-b from-[#0d151f] to-[#16202c]">
          {/* facade + shutter doors along the back. Five of them, spread: Ramp 12
              has to read as one ramp out of many, not as the only door here. */}
          <div className="absolute inset-x-0 top-0 h-[58%] bg-[#1b2532] border-b border-slate-700 flex items-end justify-between px-[4cqw]">
            {[0, 1, 2, 3, 4].map((i) => {
              const active = i === 4;
              return (
                <span key={i} className={`relative w-[8cqw] h-[72%] rounded-t-[0.5cqw] border border-b-0 transition-colors duration-500 ${active && rampLit ? "bg-[#1d3a2b] border-green-500/50" : "bg-[#141d28] border-slate-700"}`}>
                  {/* shutter slats */}
                  <span className="absolute inset-[0.4cqw] flex flex-col gap-[0.3cqw]">
                    {[0, 1, 2, 3].map((k) => <span key={k} className="flex-1 rounded-[0.15cqw] bg-black/25" />)}
                  </span>
                  {/* dock light */}
                  <span className={`absolute -top-[1.5cqw] left-1/2 -translate-x-1/2 w-[0.9cqw] h-[0.9cqw] rounded-full transition-colors duration-500 ${active && rampLit ? "bg-green-400 shadow-[0_0_1.2cqw_rgba(34,197,94,0.8)]" : "bg-slate-600"}`} />
                </span>
              );
            })}
          </div>
          {/* asphalt */}
          <span className="absolute inset-x-0 bottom-0 h-[42%] bg-[#243040]" />
          <span className="absolute inset-x-[2cqw] bottom-[4%] h-[0.25cqw] rounded-full bg-slate-600/40" style={{ maskImage: "repeating-linear-gradient(to right,#000 0 3cqw,transparent 3cqw 5cqw)", WebkitMaskImage: "repeating-linear-gradient(to right,#000 0 3cqw,transparent 3cqw 5cqw)" }} />
          {/* other trucks already working the yard — they give Ramp 12 a scale */}
          {[8, 36].map((l) => (
            <span key={l} className="absolute bottom-[6%] w-[13cqw] block opacity-40 saturate-50" style={{ left: `${l}%` }}>
              <Truck cls="w-full h-auto -scale-x-100" />
            </span>
          ))}
          {/* the ramp the driver is sent to — a sign on the door itself */}
          <span className={`absolute top-[3.7cqw] right-[8cqw] translate-x-1/2 rounded-full border px-[1.1cqw] py-[0.35cqw] text-[1.15cqw] font-bold whitespace-nowrap transition-all duration-500 z-10 ${rampLit ? "bg-green-500/20 border-green-500/60 text-green-300" : "bg-slate-800/90 border-slate-600 text-slate-500"}`}>
            {f.uiRamp}
          </span>
          {/* his truck rolls in only once the SMS has told him where to go. It
              enters from the gate side (right) nose-first, so it reads as
              driving in rather than reversing out. */}
          {truckIn && (
            <span className="qs14-truck absolute bottom-[6%] right-[4cqw] w-[14cqw] block">
              <Truck cls="w-full h-auto -scale-x-100" />
            </span>
          )}
        </div>
      </div>

      {/* ---- the counter itself: the tablet and his own handset ---- */}
      <div className="flex-1 min-h-0 flex items-end justify-center gap-[5cqw]">
        {/* ============ tablet on a stand ============ */}
        <div className={`flex flex-col items-center shrink-0 transition-opacity duration-500 ${lit(step <= S.DONE)}`}>
          <div className={`relative w-[50cqw] rounded-[2.2cqw] bg-gradient-to-b from-slate-600 via-slate-700 to-slate-800 shadow-2xl transition-shadow duration-500 ${ring(step <= S.DONE)}`} style={{ aspectRatio: "1.6 / 1" }}>
            <span className="absolute inset-[0.7cqw] rounded-[1.7cqw] bg-black" />
            {/* front camera, on the long edge — this tablet lives in landscape */}
            <span className="absolute left-[1.1cqw] top-1/2 -translate-y-1/2 w-[0.45cqw] h-[0.45cqw] rounded-full bg-slate-800" />
            <div className="absolute inset-[1.9cqw] rounded-[1.1cqw] overflow-hidden bg-[#0f1720] flex flex-col">
              {/* ---- the tablet's header, on every screen: the green Assistance
                  button (an audio call to the operators on duty), the marks, the
                  language ---- */}
              <div className="flex items-center justify-between gap-[1cqw] px-[1.2cqw] py-[0.8cqw] shrink-0 border-b border-slate-800">
                <span className="inline-flex items-center gap-[0.6cqw] rounded-full bg-green-600 px-[1.1cqw] py-[0.45cqw] text-white font-semibold text-[1.15cqw] whitespace-nowrap">
                  <Ic d={HeadsetIc} cls="w-[1.3cqw] h-[1.3cqw]" w="2.2" />{f.uiAssist}
                </span>
                <span className="flex items-center gap-[0.8cqw] min-w-0">
                  <QLogo s="2.6cqw" />
                  <span className="text-white font-bold text-[1.4cqw] truncate">{f.uiKiosk}</span>
                </span>
                <span className="inline-flex items-center gap-[0.5cqw] rounded-full border border-slate-600 px-[0.8cqw] py-[0.35cqw] text-slate-300 text-[1.05cqw] font-semibold uppercase">
                  <Flag className="w-[1.6cqw] h-[1.2cqw] rounded-[0.15cqw]" />{locale}
                </span>
              </div>

              <div className="relative flex-1 min-h-0">
                {/* ---- home: Welcome! · Touch here to check in ---- */}
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-[1.2cqw] transition-opacity duration-500" style={{ opacity: screen === "home" ? 1 : 0 }}>
                  <span className="text-white font-bold text-[3.4cqw]">{f.uiWelcome}</span>
                  <span className="relative inline-flex items-center gap-[0.8cqw] rounded-full px-[2.6cqw] py-[1.1cqw] text-white font-semibold text-[1.6cqw] shadow-lg max-w-[90%]" style={{ background: HDR }}>
                    <Ic d={TouchIc} cls="w-[1.9cqw] h-[1.9cqw] shrink-0" w="2" />
                    <span className="truncate">{f.uiTouch}</span>
                    {/* the tap that starts it */}
                    {screen === "home" && !reduced && <span className="absolute inset-0 rounded-full border-[0.3cqw] border-blue-400/60 animate-ping" style={{ animationDuration: "2s" }} />}
                  </span>
                </div>

                {/* ---- the booking, found by its code ---- */}
                <div className="absolute inset-0 flex flex-col justify-center gap-[1.4cqw] px-[4cqw] transition-opacity duration-500" style={{ opacity: screen === "lookup" ? 1 : 0 }}>
                  <span className="text-slate-400 text-[1.35cqw] font-semibold">{f.uiLookup}</span>
                  <span className="rounded-[0.8cqw] border border-blue-500 bg-[#0b1219] px-[1.4cqw] py-[1.1cqw] flex items-center gap-[0.6cqw]">
                    {step === S.LOOKUP
                      ? <span className="qs14-type font-mono font-bold text-white text-[2.4cqw] tracking-[0.12em]" style={{ animationDelay: "0.3s" }}>{BOOKING_CODE}</span>
                      : <span className="h-[1.2cqw] w-[30%] rounded-full bg-slate-700/70" />}
                    {step === S.LOOKUP && <span className="ch-caret w-[0.16cqw] h-[2.2cqw] bg-blue-400 shrink-0" />}
                  </span>
                  <span className="min-h-[3.6cqw]">
                    {step === S.LOOKUP && (
                      <span className="flex items-center gap-[0.8cqw] rounded-[0.8cqw] bg-green-500/15 border border-green-500/50 text-green-300 px-[1.2cqw] py-[0.8cqw] text-[1.3cqw] font-semibold" style={{ animation: "chpop 0.4s ease both", animationDelay: "1.9s" }}>
                        <Ic d={CheckIc} cls="w-[1.6cqw] h-[1.6cqw] shrink-0" w="2.6" />{f.uiFound}
                      </span>
                    )}
                  </span>
                </div>

                {/* ---- the form, filled from the booking; his phone typed ---- */}
                <div className="absolute inset-0 flex flex-col transition-opacity duration-500" style={{ opacity: screen === "form" ? 1 : 0 }}>
                  <span className="px-[1.6cqw] pt-[1cqw] text-slate-400 text-[1.25cqw] font-semibold">{f.uiForm}</span>
                  <div className="flex-1 min-h-0 grid grid-cols-2 gap-[1.5cqw] p-[1.2cqw] content-start">
                    <FormRow icon={UserIc} value={driver.name} on={step >= S.FORM} delay="0.2s" filled />
                    <FormRow icon={TruckIc} value={driver.plate} on={step >= S.FORM} delay="0.5s" mono filled />
                    <span className="col-span-2 flex flex-col gap-[0.6cqw] min-w-0">
                      <span className="flex items-center gap-[0.7cqw] text-[1.25cqw] font-semibold text-slate-400">
                        <Ic d={PhoneIc} cls="w-[1.4cqw] h-[1.4cqw] text-blue-400" />{f.uiPhone}
                      </span>
                      <span className={`rounded-[0.8cqw] bg-[#0b1219] border px-[1cqw] py-[1cqw] flex items-center gap-[0.6cqw] min-w-0 transition-colors duration-300 ${step === S.FORM ? "border-blue-500" : "border-slate-600"}`}>
                        <Flag className="w-[1.9cqw] h-[1.4cqw] rounded-[0.2cqw] shrink-0" />
                        <span className="text-slate-400 text-[1.3cqw] font-mono shrink-0">{ph.dial}</span>
                        {step >= S.FORM
                          ? <span className="qs14-type text-slate-100 text-[1.3cqw] font-mono font-medium truncate" style={{ animationDelay: "1.2s" }}>{ph.num}</span>
                          : <span className="h-[0.9cqw] w-[40%] rounded-full bg-slate-700/70" />}
                        {step === S.FORM && <span className="ch-caret w-[0.16cqw] h-[1.5cqw] bg-blue-400 shrink-0" />}
                      </span>
                    </span>
                  </div>
                  {/* "Is this your number?" — a card that stands on its own over the
                      form, centred, never darkening it (the tablet's KioskCardUp) */}
                  {confirmUp && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-[70%] rounded-[1.4cqw] border border-slate-600 bg-[#152030] shadow-2xl px-[2cqw] py-[1.6cqw] flex flex-col items-center gap-[1cqw]" style={{ animation: "chpop 0.35s ease both" }}>
                        <span className="text-white font-bold text-[1.7cqw] text-center">{f.uiConfirmQ}</span>
                        <span className="flex items-center gap-[0.7cqw]">
                          <Flag className="w-[2.1cqw] h-[1.55cqw] rounded-[0.2cqw] shrink-0" />
                          <span className="font-mono font-bold text-white text-[2cqw] whitespace-nowrap">{ph.dial} {ph.num}</span>
                        </span>
                        <span className="rounded-full bg-green-600 px-[3cqw] py-[0.7cqw] text-white font-bold text-[1.4cqw]" style={{ animation: "chpop 0.3s ease both", animationDelay: "1.4s" }}>{f.uiYes}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* ---- done: Check-in registered, the code in large type ---- */}
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-[0.9cqw] transition-opacity duration-500" style={{ opacity: screen === "done" ? 1 : 0 }}>
                  <span className="w-[5.6cqw] h-[5.6cqw] rounded-full bg-green-500/15 border-[0.35cqw] border-green-500/50 text-green-400 flex items-center justify-center">
                    <Ic d={CheckIc} cls="w-[3cqw] h-[3cqw]" w="2.6" />
                  </span>
                  <span className="text-green-300 font-bold text-[2.2cqw]">{f.uiDone}</span>
                  <span className="text-slate-400 text-[1.2cqw] font-semibold">{f.uiCodeLabel}</span>
                  <span className="font-mono font-bold text-white text-[3cqw] tracking-wide whitespace-nowrap">{CHECKIN_CODE}</span>
                  <span className="flex items-center gap-[0.6cqw] text-slate-400 text-[1.2cqw]">
                    <Ic d={MailIc} cls="w-[1.4cqw] h-[1.4cqw] text-blue-400" />{f.uiSmsSent}
                  </span>
                </div>
              </div>
            </div>
          </div>
          {/* stand */}
          <span className="w-[6cqw] h-[3cqw] bg-gradient-to-b from-slate-700 to-slate-800 border-x border-slate-600/70 shrink-0" />
          <span className="w-[16cqw] h-[1.6cqw] rounded-[0.8cqw] bg-gradient-to-b from-slate-600 to-slate-800 shadow-lg shrink-0" />
        </div>

        {/* ============ his own handset — no smartphone in sight ============ */}
        <div className={`flex flex-col items-center transition-opacity duration-500 ${lit(step === S.DONE || step === S.SMS)}`}>
          <FeaturePhone screen={phoneScreen} codeLabel={f.uiSmsCodeWord} notify={f.uiSmsNotify} buzzKey={step} />
        </div>
      </div>

      {/* ---- the counter surface everything stands on ---- */}
      <div className="shrink-0">
        <span className="block h-[1.2cqw] rounded-t-[0.4cqw] bg-gradient-to-b from-[#3b4a5e] to-[#2b3747] border-t border-slate-500/50" />
        <span className="h-[4cqw] rounded-b-[0.8cqw] bg-[#1b2532] border-x border-b border-slate-700 flex items-center justify-center">
          <span className="text-slate-400 text-[1.5cqw] font-semibold tracking-wide">{f.uiCounter}</span>
        </span>
      </div>
    </div>
  );
}
