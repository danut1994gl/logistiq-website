import type { FC } from "react";
import type { Translations } from "@/lib/i18n/translations";
import { ApiIcon, CheckIcon, ChartIcon, TruckIcon, UsersIcon } from "@/components/icons";

// Reports & Analytics (feature 5): what each reader of the analytics sees, in text, and what it
// decides with it (owner, 2026-11-28: "the analytics for the warehouse, the dispatchers and the
// carriers"). One card per audience: the warehouse (managers, and owners of several warehouses),
// dispatchers (bound to their departments), carriers (their portal), and the Integration API for
// the raw data. Each line is a card or a figure of the Logistiq dashboard on origin/main
// (2026-11-28); nothing here is a metric the product does not compute. The panel above it
// (AnalyticsPanel) is the same, drawn. Server Component.
export function AnalyticsAudiencesSection({ t }: { t: Translations }) {
  const f = t.f5Page;
  const cards: { icon: FC; title: string; where: string; items: string[]; why: string; tone: string }[] = [
    { icon: ChartIcon, title: f.a1t, where: f.a1w, items: [f.a1i1, f.a1i2, f.a1i3, f.a1i4, f.a1i5, f.a1i6], why: f.a1d, tone: "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400" },
    { icon: UsersIcon, title: f.a2t, where: f.a2w, items: [f.a2i1, f.a2i2, f.a2i3, f.a2i4], why: f.a2d, tone: "bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-300" },
    { icon: TruckIcon, title: f.a3t, where: f.a3w, items: [f.a3i1, f.a3i2, f.a3i3, f.a3i4, f.a3i5], why: f.a3d, tone: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-300" },
    { icon: ApiIcon, title: f.a4t, where: f.a4w, items: [f.a4i1, f.a4i2, f.a4i3, f.a4i4], why: f.a4d, tone: "bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-300" },
  ];
  return (
    <section aria-labelledby="ra5-aud-title" className="py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 id="ra5-aud-title" className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4">{f.audTitle}</h2>
          <p className="text-lg text-slate-600 dark:text-slate-300">{f.audSub}</p>
        </div>
        <ul className="grid gap-6 md:grid-cols-2">
          {cards.map((c, i) => (
            <li key={i} className="flex flex-col bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-lg">
              <div className="flex items-center gap-4 mb-4">
                <span className={`w-12 h-12 shrink-0 rounded-xl flex items-center justify-center ${c.tone}`} aria-hidden="true">
                  <c.icon />
                </span>
                <div className="min-w-0">
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">{c.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    <span className="font-semibold">{f.audWhere}:</span> {c.where}
                  </p>
                </div>
              </div>
              <ul className="space-y-3 flex-1">
                {c.items.map((item, j) => (
                  <li key={j} className="flex gap-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-500 flex items-center justify-center [&_svg]:w-3 [&_svg]:h-3" aria-hidden="true">
                      <CheckIcon />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 px-4 py-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                <span className="block text-xs font-bold uppercase tracking-widest text-[var(--link)] mb-1">{f.audWhy}</span>
                {c.why}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
