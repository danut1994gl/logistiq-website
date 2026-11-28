import { describe, it, expect } from "vitest";
import { translations } from "@/lib/i18n/translations";

// Driver-facing Romanian is formal (owner, 2026-11-26): QRGo Web speaks „Ce trebuie să faceți”,
// „Mergeți la {rampName}”, „Vă rugăm să vă prezentați la birou” since TXT-2 went live on
// 2026-11-27 (Logistiq apps/driver/messages/ro.json), and so does QRGo Driver's push (push
// function v13, supabase/functions/send-driver-notification/translations.ts). Until 2026-11-28
// the site quoted those screens informally. The QRGo Driver app's own screens (f6 sc*, the
// home qrgoDriver mockups) stay as the app in the stores says them until its formal version ships.
const INFORMAL = /Ce trebuie să faci\b|Te rugăm să te prezinți|Mergi la |Deschide în Hărți|Vino la birou|apasă pentru a deschide/;

describe("Romanian quotes of QRGo Web and the push are formal", () => {
  it("in the instructions and chat pages", () => {
    const ro = translations.ro;
    for (const [key, text] of Object.entries({ ...ro.f10Page, ...Object.fromEntries(Object.entries(ro.chatPage).map(([k, v]) => [`chat.${k}`, v])) })) {
      expect(String(text), key).not.toMatch(INFORMAL);
    }
    expect(ro.f14Page.uiSmsNotify).toBe("Mergeți la rampa 12");
  });
});
