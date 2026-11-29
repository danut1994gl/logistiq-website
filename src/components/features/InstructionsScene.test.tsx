import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { InstructionsScene } from "@/components/features/InstructionsScene";
import { translations } from "@/lib/i18n/translations";
import { locales } from "@/lib/i18n/config";

// The instructions scene (f10): the dispatcher picks an action from logistiq.cloud's menu, and
// the driver's "What to do" card on QRGo Web reads the driver's own words, never the menu label.
// QRGo Web's wait card is "Please wait" over "You need to wait {minutes}" (Logistiq origin/main
// apps/driver/components/StatusView.tsx, todo.kind 'wait'; apps/driver/messages/<l>.json
// status.pleaseWait, status.waitTimeRemainingMinutes), formal in Romanian. Until 2026-11-29 the
// card was headed with the menu label: "Wait", in Romanian „Așteaptă”, which the driver's screen
// never shows. The wait card is the scene's first frame, the one the server renders and reduced
// motion keeps.
const PLEASE_WAIT = {
  ro: "Vă rugăm să așteptați",
  en: "Please wait",
  de: "Bitte warten",
  pl: "Proszę czekać",
  hu: "Kérjük, várjon",
  bg: "Моля, изчакайте",
  fr: "Veuillez patienter",
  nl: "Even geduld",
} as const;

// QRGo Web's parking card: status.goToParking, "Go to parking: {spot}".
const GO_TO_PARKING = {
  ro: "Mergeți la parcare:",
  en: "Go to parking:",
  de: "Fahren Sie zum Parkplatz:",
  pl: "Jedź na parking:",
  hu: "Menjen a parkolóba:",
  bg: "Отидете на паркинг:",
  fr: "Allez au parking:",
  nl: "Ga naar parkeerplaats:",
} as const;

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

describe("instructions scene (f10)", () => {
  it.each(locales)("heads the driver's wait card with QRGo Web's words, not the menu label, in %s", (locale) => {
    const f = translations[locale].f10Page;
    expect(f.uiPleaseWait).toBe(PLEASE_WAIT[locale]);
    expect(f.descParking.startsWith(GO_TO_PARKING[locale]), locale).toBe(true);
    const html = renderToString(<InstructionsScene t={translations[locale]} locale={locale} />);
    expect(html).toContain(`>${escape(f.uiWhatToDo)}<`);
    expect(html).toContain(`>${escape(f.uiPleaseWait)}<`);
    expect(html).toContain(`>${escape(f.descWait)}<`);
    expect(html).not.toContain(`>${escape(f.actWait)}<`);
  });
});
