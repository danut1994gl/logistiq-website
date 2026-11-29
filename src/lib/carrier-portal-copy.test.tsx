import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { translations } from "@/lib/i18n/translations";
import { locales, type Locale } from "@/lib/i18n/config";
import { features, featurePath, featureSlug, featureTitle, featureDesc, relatedFeatures } from "@/lib/features";
import { featureShowcases } from "@/components/features/showcases";
import { CarrierPortalShowcase } from "@/components/features/CarrierPortalShowcase";
import { CarrierPortalScene } from "@/components/features/CarrierPortalScene";

// The Carrier Portal page (feature 18, 2026-11-29) says only what Logistiq origin/main does
// (9aca50682). The risky claims, pinned here:
//   - a carrier cannot create its own API key: apps/dashboard/middleware.ts admits a carrier only
//     to /dashboard, /dashboard/carrier-*, /dashboard/profile and /dashboard/support, so the key
//     page (/dashboard/api) is out of its reach although /v1/carrier/* exists
//     (documentation/api/roles-and-scopes.md, `carrier`). The API is named only where the page says so;
//   - the portal's Reports page lists reports a warehouse files about a carrier, but nothing in the
//     product files one yet (docs/superpowers/specs/2026-11-28-carrier-reports-create-design.md §0),
//     so the page never presents them;
//   - every carrier booking comes in as `scheduled` and waits for the warehouse
//     (app/dashboard/carrier-bookings/actions.ts, createCarrierBooking);
//   - QRGo Web's words are quoted as qrgo.ro says them, formally in Romanian (apps/driver/messages).

const f18 = (l: Locale) => translations[l].f18Page;
const strings = (l: Locale) => Object.entries(f18(l)).map(([k, v]) => [k, String(v)] as const);
const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

const SLUGS: Record<Locale, string> = {
  ro: "/ro/functionalitati/portal-transportatori",
  en: "/en/features/carrier-portal",
  de: "/de/funktionen/spediteur-portal",
  pl: "/pl/funkcje/portal-przewoznika",
  hu: "/hu/funkciok/fuvarozoi-portal",
  bg: "/bg/funktsii/portal-za-prevozvachi",
  fr: "/fr/fonctionnalites/portail-transporteur",
  nl: "/nl/functies/vervoerdersportaal",
};

// Each language's way of saying the portal does NOT let a carrier make a key.
const NO_KEY: Record<Locale, RegExp> = {
  ro: /nu îi permite|nu își poate/,
  en: /does not let a carrier|cannot create an API key/,
  de: /keinen (eigenen )?API-Schlüssel/,
  pl: /nie pozwala|nie może jeszcze utworzyć/,
  hu: /nem hozhat létre/,
  bg: /не позволява|не може да създаде/,
  fr: /ne permet pas|ne peut pas encore créer/,
  nl: /geen (eigen )?API-sleutel/,
};
// The keys that may name the API: the honesty note and the TMS question.
const API_KEYS = ["coBody", "q5", "a5"];

// "report" in each language: the page never offers the carrier reports.
const REPORT: Record<Locale, RegExp> = {
  ro: /raport/i,
  en: /\breport/i,
  de: /bericht|meldung/i,
  pl: /raport|zgłosze/i,
  hu: /jelentés/i,
  bg: /доклад|отчет|сигнал/i,
  fr: /rapport|signalement/i,
  nl: /rapport|melding/i,
};

// QRGo Web's own lookup words (Logistiq apps/driver/messages/<locale>.json, lookup.title,
// lookup.reference, lookup.plateHint and bookingFound).
const QRGO_WEB: Record<Locale, [string, string, string]> = {
  ro: ["Găsiți programarea", "Codul programării sau numărul comenzii", "Programare găsită! Detaliile au fost completate."],
  en: ["Find your booking", "Booking code or order number", "Booking found! Details pre-filled."],
  de: ["Buchung finden", "Buchungscode oder Auftragsnummer", "Buchung gefunden! Details wurden ausgefüllt."],
  pl: ["Znajdź swoją rezerwację", "Kod rezerwacji lub numer zamówienia", "Rezerwacja znaleziona! Dane zostały uzupełnione."],
  hu: ["Keresse meg a foglalását", "Foglalási kód vagy rendelésszám", "Foglalás megtalálva! Az adatok kitöltve."],
  bg: ["Намерете резервацията", "Код на резервацията или номер на поръчката", "Резервацията е намерена! Данните са попълнени."],
  fr: ["Trouvez votre réservation", "Code de réservation ou numéro de commande", "Réservation trouvée ! Détails pré-remplis."],
  nl: ["Zoek uw boeking", "Boekingscode of ordernummer", "Boeking gevonden! Details zijn ingevuld."],
};

describe("carrier portal page (f18): route", () => {
  it("is feature 18, with its own showcase and related pages", () => {
    const feature = features.find((f) => f.id === 18);
    expect(feature).toBeDefined();
    expect(featureShowcases[18]).toBe(CarrierPortalShowcase);
    expect(relatedFeatures(feature!).map((f) => f.id)).toEqual([11, 5, 14]);
  });

  it.each(locales)("has its localized URL in %s", (locale) => {
    expect(featurePath(locale, 18)).toBe(SLUGS[locale]);
    expect(featureSlug(18, locale)).toBe(SLUGS[locale].split("/").pop());
    expect(featureTitle(translations[locale], 18)).toBeTruthy();
    expect(featureDesc(translations[locale], 18)).toBeTruthy();
  });
});

describe("carrier portal page (f18): copy", () => {
  it.each(locales)("renders every section's copy in %s", (locale) => {
    const f = f18(locale);
    const html = renderToString(<CarrierPortalShowcase t={translations[locale]} locale={locale} />);
    for (const key of ["title", "subtitle", "flowTitle", "s1t", "s5d", "benTitle", "b1a", "b2b", "b3c", "specTitle", "k9", "v5", "anTitle", "anLink", "coTitle", "coBody", "faqTitle", "q1", "q6", "a6"] as const) {
      expect(html, `${locale}.${key}`).toContain(escape(f[key]));
    }
    // the analytics page is linked, not repeated
    expect(html).toContain(`href="${featurePath(locale, 5)}"`);
    // FAQ and HowTo structured data for this page
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain('"@type":"HowTo"');
  });

  it.each(locales)("leaves no string empty in %s", (locale) => {
    for (const [key, text] of strings(locale)) expect(text.trim(), `${locale}.${key}`).not.toBe("");
  });
});

describe("carrier portal page (f18): claims", () => {
  it.each(locales)("never offers a carrier its own API key in %s", (locale) => {
    for (const [key, text] of strings(locale)) {
      if (!API_KEYS.includes(key)) expect(text, `${locale}.${key}`).not.toMatch(/\bAPI\b/);
    }
    expect(f18(locale).coBody).toMatch(NO_KEY[locale]);
    expect(f18(locale).a5).toMatch(NO_KEY[locale]);
    expect(featureDesc(translations[locale], 18)).not.toMatch(/\bAPI\b/);
  });

  it.each(locales)("does not present carrier reports, which nothing files yet, in %s", (locale) => {
    for (const [key, text] of strings(locale)) expect(text, `${locale}.${key}`).not.toMatch(REPORT[locale]);
    expect(featureDesc(translations[locale], 18)).not.toMatch(REPORT[locale]);
  });

  it.each(locales)("says every booking comes in as scheduled and waits for the warehouse in %s", (locale) => {
    const f = f18(locale);
    expect(f.s4d).toContain(f.uiScheduled);
    expect(f.coBody).toContain(f.uiScheduled);
    expect(f.v4).toContain("7KM 4XPQ");
    expect(f.s5d).toContain("7KM 4XPQ");
  });

  it.each(locales)("quotes QRGo Web's own words in %s", (locale) => {
    const f = f18(locale);
    expect([f.uiLookupTitle, f.uiLookup, f.uiFound]).toEqual(QRGO_WEB[locale]);
  });

  it("speaks to the Romanian warehouse informally and quotes the driver's screen formally", () => {
    const f = f18("ro");
    expect(f.s1d).toMatch(/\bactivezi\b/);
    expect(f.uiLookupTitle).toBe("Găsiți programarea");
    for (const [key, text] of strings("ro")) expect(text, key).not.toMatch(/Găsește programarea|Caută programarea/);
  });
});

describe("carrier portal scene (f18)", () => {
  it.each(locales)("renders the same first frame every time, the slot grid, in %s", (locale) => {
    const f = f18(locale);
    const a = renderToString(<CarrierPortalScene t={translations[locale]} locale={locale} />);
    const b = renderToString(<CarrierPortalScene t={translations[locale]} locale={locale} />);
    expect(a).toBe(b);
    expect(a).toContain('data-phase="0"');
    expect(a).toContain('aria-hidden="true"');
    for (const label of [f.uiNewBooking, f.uiSelectSlot, f.uiScheduled, f.uiCode, f.uiLookup]) {
      expect(a, `${locale}: ${label}`).toContain(escape(label));
    }
    expect(a).not.toMatch(/\bAPI\b/);
  });
});

describe("carrier portal page (f18): llms.txt", () => {
  it("is listed in /llms.txt and /llms-full.txt", async () => {
    const { GET: llms } = await import("@/app/llms.txt/route");
    const { GET: llmsFull } = await import("@/app/llms-full.txt/route");
    for (const GET of [llms, llmsFull]) {
      expect(await GET().text()).toContain(`${featurePath("en", 18)}`);
    }
  });
});
