import type { Translations } from "@/lib/i18n/translations";

// Second illustrations for the mid-page `split` sections (f17's). Small,
// static, presentational diagrams — they sit beside prose, so they explain one
// idea each rather than animate a flow. Server Components. aria-hidden.
//
// Each fills the split section's dark 4:3 panel (which is `isolate` + bordered),
// so the root is the usual @container absolute-inset pattern.

// ── f17: "Two flags that shape a department" ────────────────────────────────
// A department card with the two real checkboxes — Entry Point (one per
// warehouse) and Office / Reception — shown as what they are: flags on the
// department, not roles or access levels.
export function DeptFlagsArt({ t }: { t: Translations }) {
  const f = t.f17Page;
  const flags: { label: string; note: string; on: boolean }[] = [
    { label: f.uiEntryPoint, note: f.uiOnePer, on: true },
    { label: f.uiOffice, note: "", on: false },
  ];
  return (
    <div className="@container absolute inset-0 p-[4cqw] flex flex-col justify-center gap-[2.4cqw] select-none" aria-hidden="true">
      <span className="text-slate-500 text-[1.8cqw] uppercase tracking-wide font-semibold">{f.uiDepartments}</span>
      <div className="rounded-[2.4cqw] border border-slate-700 bg-slate-900/60 p-[3cqw] flex flex-col gap-[2.4cqw]">
        <span className="flex items-center gap-[1.8cqw]">
          <span className="w-[7cqw] h-[7cqw] rounded-[1.4cqw] bg-blue-500/20 text-blue-300 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" className="w-[4cqw] h-[4cqw]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 21V9l9-5 9 5v12M8 21v-6h8v6M8 12h8" />
            </svg>
          </span>
          <span className="text-white font-bold text-[3cqw]">Reception</span>
        </span>
        {flags.map((fl) => (
          <span key={fl.label} className={`flex items-center gap-[1.8cqw] rounded-[1.4cqw] border px-[2.2cqw] py-[1.8cqw] ${fl.on ? "border-emerald-500/40 bg-emerald-500/10" : "border-slate-700 bg-slate-800/40"}`}>
            <span className={`w-[3.4cqw] h-[3.4cqw] rounded-[0.8cqw] border-[0.35cqw] flex items-center justify-center shrink-0 ${fl.on ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-600 text-transparent"}`}>
              <svg viewBox="0 0 24 24" className="w-[2.2cqw] h-[2.2cqw]" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12l5 5L20 6" /></svg>
            </span>
            <span className="flex flex-col min-w-0">
              <span className={`font-semibold text-[2.4cqw] ${fl.on ? "text-white" : "text-slate-300"}`}>{fl.label}</span>
              {fl.note && <span className="text-slate-500 text-[1.7cqw]">{fl.note}</span>}
            </span>
          </span>
        ))}
      </div>
      <span className="text-slate-500 text-[1.7cqw] leading-snug">{f.coTitle}</span>
    </div>
  );
}

// ── f2: "Unload, then load, in one visit" ───────────────────────────────────
// A two-operation visit (Logistiq phase 1b, released 2026-11-24) in three bands,
// each quoting the product's own words in the page's language:
//   1. the first ramp assignment's question „The same ramp for loading too?” with
//      „No, another ramp” chosen and the loading ramp it plans;
//   2. the yard: the truck unloading at ramp A, ramp B carrying the map's
//      „next: {trucks}” chip (the turn order), and „Move to loading” between them
//      with its 10-minute „Undo ({minutes} min left)”;
//   3. the driver's „What to do” card on QRGo Web: „Unloading finished. Go to
//      {ramp} for loading.” (formal wording in every language, as qrgo.ro says it).
// Static on purpose: one frame, the same on the server and in the browser, so
// nothing moves for reduced motion and nothing can mismatch on hydration.
const TWO_OP_PLATE = "CJ 24 QRG";

function StepDot({ n }: { n: number }) {
  return (
    <span className="w-[4.2cqw] h-[4.2cqw] rounded-full bg-blue-600 text-white text-[2.3cqw] font-bold flex items-center justify-center shrink-0">
      {n}
    </span>
  );
}

export function TwoOperationArt({ t }: { t: Translations }) {
  const d = t.dockPage;
  const rampA = d.twoUiRampA;
  const rampB = d.twoUiRampB;
  return (
    <div className="@container absolute inset-0 p-[3.6cqw] flex flex-col justify-center gap-[2cqw] select-none" aria-hidden="true">
      {/* 1 — the first ramp assignment plans the loading ramp */}
      <div className="rounded-[2cqw] border border-slate-700 bg-slate-900/70 p-[2.4cqw] flex flex-col gap-[1.8cqw]">
        <span className="flex items-center gap-[1.6cqw]">
          <StepDot n={1} />
          <span className="text-white font-semibold text-[3cqw] leading-tight">{d.twoUiQuestion}</span>
        </span>
        <span className="grid grid-cols-2 gap-[1.6cqw]">
          <span className="flex items-center gap-[1.2cqw] rounded-[1.4cqw] border border-slate-700 bg-slate-800/40 px-[1.8cqw] py-[1.4cqw]">
            <span className="w-[2.6cqw] h-[2.6cqw] rounded-full border-[0.3cqw] border-slate-500 shrink-0" />
            <span className="text-slate-400 text-[2.5cqw] leading-tight">{d.twoUiSame}</span>
          </span>
          <span className="flex items-center gap-[1.2cqw] rounded-[1.4cqw] border border-blue-500/50 bg-blue-500/10 px-[1.8cqw] py-[1.4cqw]">
            <span className="w-[2.6cqw] h-[2.6cqw] rounded-full border-[0.3cqw] border-blue-400 flex items-center justify-center shrink-0">
              <span className="w-[1.3cqw] h-[1.3cqw] rounded-full bg-blue-400" />
            </span>
            <span className="text-white text-[2.5cqw] leading-tight">{d.twoUiOther}</span>
          </span>
        </span>
        <span className="flex items-center justify-end gap-[1.4cqw] text-[2.4cqw]">
          <span className="text-slate-400">{d.twoUiLoadingRamp}</span>
          <span className="rounded-[1cqw] bg-blue-500/20 text-blue-200 font-semibold px-[1.6cqw] py-[0.6cqw]">{rampB}</span>
        </span>
      </div>

      {/* 2 — the yard: the queue under the loading ramp, the move, its undo */}
      <div className="rounded-[2cqw] border border-slate-700 bg-slate-900/70 p-[2.4cqw] flex items-stretch gap-[1.8cqw]">
        <StepDot n={2} />
        <span className="w-[24%] shrink-0 rounded-[1.4cqw] border border-green-500/40 bg-green-500/10 p-[1.4cqw] flex flex-col gap-[0.8cqw]">
          <span className="text-slate-300 text-[2.3cqw] font-semibold">{rampA}</span>
          <span className="rounded-[0.8cqw] bg-slate-800 text-white text-[2.2cqw] font-mono px-[1cqw] py-[0.4cqw] self-start">{TWO_OP_PLATE}</span>
          <span className="text-green-300 text-[2.2cqw]">{d.uiUnloading}</span>
        </span>
        <span className="flex-1 min-w-0 flex flex-col items-center justify-center gap-[1.2cqw]">
          <span className="rounded-[1.2cqw] bg-blue-600 text-white text-[2.4cqw] font-semibold px-[1.8cqw] py-[0.9cqw] text-center leading-tight">{d.twoUiMove}</span>
          <svg viewBox="0 0 100 8" className="w-full h-[2cqw] text-slate-500" preserveAspectRatio="none">
            <path d="M2 4h92M88 1l6 3-6 3" fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-200 text-[2.2cqw] px-[1.6cqw] py-[0.5cqw] text-center leading-tight">{d.twoUiUndo.replace("{minutes}", "10")}</span>
        </span>
        <span className="w-[24%] shrink-0 rounded-[1.4cqw] border border-dashed border-violet-400/50 bg-violet-500/10 p-[1.4cqw] flex flex-col gap-[0.8cqw]">
          <span className="text-slate-300 text-[2.3cqw] font-semibold">{rampB}</span>
          <span className="rounded-[0.8cqw] bg-violet-500/20 text-violet-200 text-[2.1cqw] px-[1cqw] py-[0.4cqw] leading-tight">{d.twoUiNext.replace("{trucks}", TWO_OP_PLATE)}</span>
        </span>
      </div>

      {/* 3 — the driver's „What to do” card on QRGo Web */}
      <div className="rounded-[2cqw] border border-slate-700 bg-slate-900/70 p-[2.4cqw] flex items-center gap-[1.8cqw]">
        <StepDot n={3} />
        <span className="flex-1 min-w-0 rounded-[1.6cqw] border border-green-500/30 bg-green-900/30 p-[1.8cqw] flex flex-col gap-[0.6cqw]">
          <span className="flex items-center justify-between gap-[1.4cqw]">
            <span className="text-green-300 font-semibold text-[2.4cqw]">{d.twoUiWhatToDo}</span>
            <span className="text-slate-500 text-[1.9cqw]">QRGo Web</span>
          </span>
          <span className="text-green-100 font-bold text-[2.9cqw] leading-snug">{d.twoUiDriver.replace("{ramp}", rampB)}</span>
        </span>
      </div>
    </div>
  );
}
