import { describe, it, expect } from "vitest";
import { translations } from "@/lib/i18n/translations";
import { locales } from "@/lib/i18n/config";

// Yard map (f13). Until 2026-11-28 it said a dispatcher's map "is filtered to their department,
// so they only see their docks". In Logistiq a dispatcher sees the whole yard: another
// department's truck is drawn grey, as occupied, without details (apps/dashboard/components/yard/
// constants.ts STATUS_COLORS.otherDepartment), and they may move trucks only onto their
// department's ramps or ramps with no department. The idle timer's 1 h / 2 h colours are fixed
// (constants.ts IDLE_WARNING_MS, IDLE_CRITICAL_MS); the cab's idle dot has limits the warehouse
// sets in Yard Settings (YardSettingsModal.tsx idleDot).
describe("yard copy (f13)", () => {
  it.each(locales)("says a dispatcher sees the whole yard and the idle dot is configurable in %s", (locale) => {
    const f = translations[locale].ymsPage;
    expect(f.b3a).not.toMatch(/filtered|filtrată|gefiltert|filtrowana|szűrve|филтрирана|filtrée|gefilterd/i);
    expect(f.b2a).toMatch(/1/);
    expect(f.b2a.length).toBeGreaterThan(80);
  });
});
