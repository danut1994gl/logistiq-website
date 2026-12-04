import { describe, it, expect } from "vitest";
import { translations } from "@/lib/i18n/translations";
import { locales, type Locale } from "@/lib/i18n/config";
import { renderPage } from "@/lib/testing/render-page";
import PrivacyPage from "@/app/[locale]/privacy/page";

// Who is controller and who is processor (owner, 2026-11-26, D4), as qrgo.ro's own policy
// already tells drivers: the warehouse, our client, is the controller of its drivers'
// check-in data and the company processes it on the warehouse's behalf; the company is the
// controller of the dashboard's accounts, billing and the website's contact form. Until then
// the privacy policy called the company "the Data Controller" of everything. The words are
// the GDPR's own in each language.
const CONTROLLER: Record<Locale, RegExp> = {
  ro: /operator(ul)? de date/i,
  en: /controller/i,
  de: /Verantwortliche/,
  pl: /administrator/i,
  hu: /adatkezelő/i,
  bg: /администратор/i,
  fr: /responsable du traitement/i,
  nl: /verwerkingsverantwoordelijke/i,
};
const PROCESSOR: Record<Locale, RegExp> = {
  ro: /persoană împuternicită/i,
  en: /processor/i,
  de: /Auftragsverarbeiter/,
  pl: /podmiot(em)? przetwarzając/i,
  hu: /adatfeldolgozó/i,
  bg: /обработващ лични данни/i,
  fr: /sous-traitant/i,
  nl: /verwerker\b/i,
};

describe("privacy policy and terms, the two roles", () => {
  it.each(locales)("%s states both roles where it must, and calls the company controller of nothing more", (locale) => {
    const { privacy, terms, cookies } = translations[locale];
    expect(privacy.intro.roles.controller.desc).toMatch(CONTROLLER[locale]);
    const processor = privacy.intro.roles.processor.desc;
    expect(processor).toMatch(CONTROLLER[locale]);
    expect(processor).toMatch(PROCESSOR[locale]);
    // Drivers' data also arrives from the warehouse's own systems, through the Integration API
    // (bookings; final review N5, 2026-11-27).
    for (const name of ["qrgo.ro", "QRGo Driver", "QRGo Self", "API"]) expect(processor).toContain(name);
    for (const text of [privacy.contact.operator, terms.article10.items[3]]) {
      expect(text).toMatch(CONTROLLER[locale]);
      expect(text).toMatch(PROCESSOR[locale]);
    }
    expect(privacy.intro.p1).not.toMatch(CONTROLLER[locale]);
    // The cookie policy's contact box names the company, not a role (the critic's S4).
    expect(cookies.contact.operator).not.toMatch(CONTROLLER[locale]);
    expect(cookies.contact.operator).not.toMatch(PROCESSOR[locale]);
  });

  it.each(locales)("%s lists the drivers' data apart, and the location stays on the phone", (locale) => {
    const { dataCollected, legalBasis } = translations[locale].privacy;
    expect(dataCollected.activity.items).toHaveLength(6);
    expect(dataCollected.technical.items).toHaveLength(3);
    expect(dataCollected.technical.items[2]).toMatch(/\b12\b/);
    expect(JSON.stringify(dataCollected.technical)).not.toMatch(/GPS/);
    expect(dataCollected.locationNote).toContain("QRGo Driver");
    // The consent card no longer names GPS coordinates (the critic's M3).
    expect(legalBasis.consent.desc).not.toMatch(/GPS/);
    expect(legalBasis.consent.desc).toContain("QRGo Driver");
  });

  // A check-in also holds the countries of the plates and of the transport company (Logistiq's
  // migration 317), the truck's Euro norm and, where the warehouse switched it on, the driver's
  // nationality (Logistiq's migration 458, 2026-12-04); the list names them in every language.
  const NEW_FACTS: Record<Locale, { nationality: RegExp; country: RegExp }> = {
    ro: { nationality: /naționalitate/, country: /țar/ },
    en: { nationality: /nationality/, country: /country/ },
    de: { nationality: /Staatsangehörigkeit/, country: /Land/ },
    pl: { nationality: /obywatelstwo/, country: /kraj/ },
    hu: { nationality: /állampolgárság/, country: /ország/ },
    bg: { nationality: /гражданство/, country: /държав/ },
    fr: { nationality: /nationalité/, country: /pays/ },
    nl: { nationality: /nationaliteit/, country: /land/ },
  };
  it.each(locales)("%s lists the nationality, the Euro norm and the plate and company countries", (locale) => {
    const items = translations[locale].privacy.dataCollected.activity.items;
    expect(items[0]).toMatch(NEW_FACTS[locale].nationality);
    expect(items[1]).toMatch(/euro|евро/i);
    expect(items[1].match(new RegExp(NEW_FACTS[locale].country.source, "g"))?.length ?? 0).toBeGreaterThanOrEqual(2);
  });

  it.each(locales)("the %s privacy page shows both role titles", async (locale) => {
    const html = await renderPage(PrivacyPage, locale);
    const { roles } = translations[locale].privacy.intro;
    expect(html).toContain(roles.controller.title);
    expect(html).toContain(roles.processor.title);
  });
});

// A carrier's fleet data reaches the warehouses it books with (Logistiq's migration 461,
// 2026-12-04, public.checkin_carrier_facts): on the check-ins of those bookings, a warehouse's
// operators who see the check-in read the linked driver's nationality and the truck's Euro norm
// (only where the warehouse switched those fields on) and the countries of the truck's and the
// trailer's plates. The privacy policy says so after the drivers' data, and the terms in
// article 4, after the carrier's account, in every language.
describe("a carrier's fleet data shown to the warehouses it books with", () => {
  const FLEET: Record<Locale, RegExp[]> = {
    ro: [/naționalitate/, /norma Euro/, /țar/, /activat/],
    en: [/nationality/, /Euro norm/, /countr/, /turned those fields on/],
    de: [/Staatsangehörigkeit/, /Euro-Norm/, /Land/, /aktiviert/],
    pl: [/obywatelstwo/, /norma Euro/, /kraj/, /włączył/],
    hu: [/állampolgárság/, /Euro-norm/, /ország/, /bekapcsolta/],
    bg: [/гражданство/, /евро норма/, /държава/, /включил/],
    fr: [/nationalité/, /norme Euro/, /pays/, /activé/],
    nl: [/nationaliteit/, /euronorm/, /land/, /ingeschakeld/],
  };
  it.each(locales)("%s says it in the privacy policy and in the terms' article 4", (locale) => {
    const { privacy, terms } = translations[locale];
    for (const text of [privacy.dataCollected.carrierFleetNote, terms.article4.items[3]]) {
      for (const fact of FLEET[locale]) expect(text).toMatch(fact);
    }
  });

  it.each(locales)("the %s privacy page shows the paragraph", async (locale) => {
    const html = await renderPage(PrivacyPage, locale);
    expect(html).toContain(translations[locale].privacy.dataCollected.carrierFleetNote);
  });
});
