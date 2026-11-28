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

// Dock assignment, chat and the app (f2, f3, f6). Until 2026-11-28 they said the driver "gets
// the assigned dock automatically by push, SMS and WhatsApp" and "push to the mobile app, plus
// SMS and WhatsApp". Each channel is the warehouse's to turn on: the status push needs
// "App Notifications" (chat messages push regardless), SMS goes from the warehouse's own verified
// Twilio or Vonage account, WhatsApp only when turned on; chat itself starts off for a new
// warehouse (apps/dashboard/app/dashboard/organizations/actions.ts, chat_enabled: false).
const APP: Record<Locale, string> = {
  ro: "Notificări Aplicație", en: "App Notifications", de: "App-Benachrichtigungen", pl: "Powiadomienia w aplikacji",
  hu: "Alkalmazásértesítések", bg: "Известия в приложението", fr: "Notifications de l'application", nl: "App-meldingen",
};

describe("dock, chat and app copy: channels the warehouse turns on", () => {
  it.each(locales)("names the App Notifications switch beside the dock push in %s", (locale) => {
    const t = translations[locale];
    for (const [key, text] of Object.entries({
      "dockPage.a3": t.dockPage.a3, "chatPage.a3": t.chatPage.a3, "chatPage.b2a": t.chatPage.b2a, "f6Page.b2b": t.f6Page.b2b,
    })) {
      expect(text, `${locale}.${key}`).toContain(APP[locale]);
    }
    expect(t.chatPage.a1).toMatch(/QRGo[ -]Self/);
  });

  it("no longer promises every channel unconditionally", () => {
    const t = translations.en;
    expect(t.dockPage.b2a).not.toMatch(/automatically by push, SMS and WhatsApp/);
    expect(t.chatPage.a3).not.toMatch(/plus SMS and WhatsApp for status alerts/);
    expect(t.f6Page.b2b).not.toMatch(/every driver instantly/);
  });
});

// Ramp changes and the driver's own confirmation (f2, f10). Since 2026-11-17 a changed ramp or
// spot is told as a change naming the new place and the old one, and one taken back is told as
// withdrawn (checkin-texts.ts ramp_changed, ramp_withdrawn; QRGo Web status.rampChangedGoTo,
// rampWithdrawn); every ramp assignment takes an optional 300-character message (text-cap.ts);
// and a QRGo Web driver confirms "Unloading finished" himself (driverReport.buttonUnloading),
// which QRGo Driver gets only with its next store version. Until 2026-11-28 f10 said the driver
// has "no read receipt" and no way to confirm anything.
describe("ramp changes and the driver's confirmation (f2, f10)", () => {
  it.each(locales)("says it in %s", (locale) => {
    const t = translations[locale];
    expect(t.dockPage.a1).toMatch(/300/);
    expect(t.dockPage.a5).toMatch(/qrgo\.ro/);
    expect(t.dockPage.a5).toMatch(/QRGo Driver/);
    expect(t.f10Page.a4).toContain(t.f10Page.uiAccept);
  });
});
