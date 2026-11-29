import { describe, it, expect } from "vitest";
import { translations } from "@/lib/i18n/translations";

// Early Check-in (the f11 card and the home page's driver benefits). In Logistiq it is an optional
// check-in field, off until the warehouse turns it on (apps/dashboard/components/settings/
// warehouse-settings-form-state.ts: early_checkin visible: false by default; apps/driver/lib/
// checkin-field-rules.ts isEarlyCheckinOffered), and a declaration only: the driver picks an
// arrival time instead of "I have arrived" and nothing is reserved (f11Page.a2). Until 2026-11-29
// the card said, in all 8 languages, that drivers can check in on the road and schedule their
// arrival, and the home page that they can schedule their arrival from the road, with no word of
// the warehouse's switch.
const NAME = {
  ro: "Early Check-in",
  en: "Early Check-in",
  de: "Früher Check-in",
  pl: "Wczesna odprawa",
  hu: "Korai bejelentkezés",
  bg: "Ранно чекиране",
  fr: "Check-in anticipé",
  nl: "Vroege check-in",
} as const;

describe("Early Check-in copy", () => {
  it.each(Object.keys(NAME) as (keyof typeof NAME)[])("names the warehouse's switch in %s", (locale) => {
    const t = translations[locale];
    expect(t.f11Page.q2).toContain(NAME[locale]);
    expect(t.features.feature11Desc).toContain(NAME[locale]);
    expect(t.benefits.drivers3).toContain(NAME[locale]);
  });

  it("promises no check-in from the road and no scheduled slot", () => {
    const en = translations.en;
    expect(en.features.feature11Desc).not.toMatch(/on the road|schedule their/);
    expect(en.features.feature11Desc).toMatch(/without reserving a slot/);
    expect(en.benefits.drivers3).not.toMatch(/on the road|schedule/i);
    expect(translations.ro.features.feature11Desc).not.toMatch(/din drum/);
  });
});
