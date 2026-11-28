import { describe, it, expect } from "vitest";
import { translations } from "@/lib/i18n/translations";
import { locales, type Locale } from "@/lib/i18n/config";

// Driver instructions (f10). Until 2026-11-28, in all 8 languages, the page said the
// instructions are "not sent by SMS" and arrive "over a live realtime channel — no refresh and
// no SMS". In Logistiq, Wait, Call to Office, Send to Parking and Other Action are texted by SMS
// when the warehouse has SMS on and sent on WhatsApp when it has WhatsApp on
// (apps/dashboard/lib/actions/checkin-actions.ts ACTION_TEMPLATE → lib/actions/checkin-texts.ts
// sendStatusChangeTexts), and the status page re-reads the check-in every 5 seconds
// (apps/driver/components/StatusView.tsx, "Polling fallback").
const NO_SMS: Record<Locale, RegExp> = {
  ro: /nu se trimit prin SMS|fără SMS/i,
  en: /not sent by SMS|no SMS/i,
  de: /nicht verschickt|ohne SMS/i,
  pl: /nie są wysyłane SMS|bez SMS/i,
  hu: /nem SMS-ben|SMS nélkül/i,
  bg: /не се изпращат по SMS|без SMS/i,
  fr: /ne sont pas envoyées par SMS|sans SMS/i,
  nl: /niet per sms|zonder sms/i,
};

describe("driver instructions copy (f10)", () => {
  it.each(locales)("says the instructions go by SMS and WhatsApp where the warehouse has them on, in %s", (locale) => {
    const f = translations[locale].f10Page;
    for (const [key, text] of Object.entries({ subtitle: f.subtitle, probP2: f.probP2, a1: f.a1, v6: f.v6 })) {
      expect(text, `${locale}.${key}`).not.toMatch(NO_SMS[locale]);
      expect(text, `${locale}.${key}`).toMatch(/SMS/i);
      expect(text, `${locale}.${key}`).toMatch(/WhatsApp/);
    }
  });

  it("no longer promises a realtime connection with no polling", () => {
    const f = translations.en.f10Page;
    expect(`${f.a1} ${f.v6} ${f.probP2}`).not.toMatch(/no polling|realtime connection|realtime channel/i);
  });
});
