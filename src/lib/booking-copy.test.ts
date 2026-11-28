import { describe, it, expect } from "vitest";
import { translations } from "@/lib/i18n/translations";
import { locales } from "@/lib/i18n/config";

// Scheduling (f11). Until 2026-11-28 the page said the driver checks in by typing "the booking
// reference" and that a no-show booking comes back "if you switch on reactivation". In Logistiq
// a driver finds a booking by its 7-character code, or by the order number together with the
// plate (migration 355 kiosk_lookup_booking, apps/driver lookup.reference), and a booking whose
// slot has passed is rescheduled, never reactivated (BK-2, migration 404, the database's
// bookings_status_not_reopened_past; the dashboard's actionErrors.reactivatePastDay).
describe("scheduling copy (f11)", () => {
  it.each(locales)("names the 7-character booking code in %s", (locale) => {
    const f = translations[locale].f11Page;
    for (const [key, text] of Object.entries({ a1: f.a1, s2d: f.s2d, b1c: f.b1c, b1b: f.b1b })) {
      if (key === "b1b") continue;
      expect(text, `${locale}.${key}`).toMatch(/\b7\b/);
    }
    expect(f.s2d).toMatch(/365/);
  });

  it("says a passed booking is rescheduled, not brought back", () => {
    const f = translations.en.f11Page;
    expect(f.a3).not.toMatch(/unless you switch on reactivation/i);
    expect(f.a3).toMatch(/can no longer be reactivated/);
    expect(f.b3a).not.toMatch(/booking reference/i);
  });
});
