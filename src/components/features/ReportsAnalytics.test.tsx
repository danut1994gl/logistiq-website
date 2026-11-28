import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { ReportsAnalyticsShowcase } from "@/components/features/ReportsAnalyticsShowcase";
import { AnalyticsPanel } from "@/components/features/AnalyticsPanel";
import { translations } from "@/lib/i18n/translations";
import { locales } from "@/lib/i18n/config";

// The Reports & Analytics page (owner, 2026-11-28): what the warehouse, its dispatchers and its
// carriers each see. The panel's role switcher, the audiences section and the six questions
// render in every language; the first render is the warehouse with whole figures, the same on the
// server and on the client's first paint (CLAUDE.md, rule 6).

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

describe("reports & analytics page", () => {
  it.each(locales)("renders the three readers, the API card and the six questions in %s", (locale) => {
    const f = translations[locale].f5Page;
    const html = renderToString(<ReportsAnalyticsShowcase t={translations[locale]} locale={locale} />);
    const keys = [
      "rWh", "rDisp", "rCar", "sample", "audTitle",
      "a1t", "a1i1", "a1i5", "a1d", "a2t", "a2i1", "a2i2", "a2d", "a3t", "a3i4", "a3i5", "a3d", "a4t", "a4i1", "a4d",
      "q1", "q2", "q3", "q4", "q5", "q6",
    ] as const;
    for (const k of keys) expect(html, `${locale}.${k}`).toContain(escape(f[k]));
    // no figure of the old panel the product does not compute (a throughput chart, a status funnel)
    expect(Object.keys(f)).not.toContain("cThroughput");
    expect(Object.keys(f)).not.toContain("sCompleted");
  });

  it.each(locales)("draws the role switcher as three buttons, the warehouse pressed, in %s", (locale) => {
    const f = translations[locale].f5Page;
    const html = renderToString(<AnalyticsPanel t={translations[locale]} />);
    expect(html).toContain(`role="group" aria-label="${escape(f.tabsAria)}"`);
    const buttons = html.match(/<button type="button" aria-pressed="(true|false)"/g) ?? [];
    expect(buttons).toHaveLength(3);
    expect(buttons.filter((b) => b.includes('"true"'))).toHaveLength(1);
    expect(html).toMatch(new RegExp(`aria-pressed="true"[^>]*>${escape(f.rWh)}</button>`));
    // the warehouse view, figures whole: the owner's three warehouses and the 7-day completed count
    expect(html).toContain(escape(f.owner));
    expect(html).toContain(">286<");
    expect(html).toContain("Timișoara");
    // the illustration is hidden from assistive tech; the text version is the audiences section
    expect(html).toContain('aria-hidden="true" class="p-3');
  });

  it("renders the same markup twice (no clock, host or random in the first render)", () => {
    const a = renderToString(<AnalyticsPanel t={translations.ro} />);
    const b = renderToString(<AnalyticsPanel t={translations.ro} />);
    expect(a).toBe(b);
  });
});
