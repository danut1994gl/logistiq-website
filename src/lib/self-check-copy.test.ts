import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { translations } from "@/lib/i18n/translations";
import { locales, type Locale } from "@/lib/i18n/config";

// QRGo Self (feature 14) is the counter tablet of Logistiq's apps/driver-self. Until
// 2026-11-28, in all 8 languages, its page, the features list and the integrations page's
// tip said a printer stood beside it, the driver confirmed his number with a code sent by
// SMS and left with a printed ticket, and its scene drew a receipt printer and a six-digit
// SMS code. The product has no printer and no code to type: the tablet asks "Is this your
// number?" on screen (kiosk_strings.dart confirm.question), shows the check-in's code
// (CI-…) when it is registered and texts the same code to the driver
// (apps/dashboard/app/api/kiosk/checkin/route.ts, step 6).
const PRINTED: Record<Locale, RegExp> = {
  ro: /imprimant|tichet|tipărit/i,
  en: /printer|ticket|printed/i,
  de: /drucker|ticket|gedruckt|beleg/i,
  pl: /drukark|bilet|wydruk|kwit/i,
  hu: /nyomtató|jegy|nyomtatott/i,
  bg: /принтер|билет|разпечат|талон/i,
  fr: /imprimante|ticket|imprimé/i,
  nl: /printer|ticket|bonnetje|geprint/i,
};

describe("QRGo Self copy (f14)", () => {
  it.each(locales)("names no printer and no printed ticket in %s", (locale) => {
    const t = translations[locale];
    const texts = [...Object.values(t.f14Page), t.features.feature14Desc, t.f16Page.tipSelf];
    for (const text of texts) expect(String(text)).not.toMatch(PRINTED[locale]);
  });

  it.each(locales)("quotes the tablet's own confirmation question in %s", (locale) => {
    const f = translations[locale].f14Page;
    expect(f.probP2).toContain(f.uiConfirmQ);
    expect(f.a2).toContain(f.uiConfirmQ);
    expect(f.a4).toContain(f.uiAssist);
  });

  it("draws no printer and no SMS code in the scene", () => {
    const src = readFileSync(fileURLToPath(new URL("../components/features/SelfCheckScene.tsx", import.meta.url)), "utf8");
    const code = src.replace(/\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
    expect(code).not.toMatch(/printer|ticket|SMS_CODE|418902/i);
    expect(code).toMatch(/CI-\d{6}-\d{4}/);
  });
});
