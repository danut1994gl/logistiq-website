import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { translations } from "@/lib/i18n/translations";

// QRGo Access is the whole gate product (owner, 2026-11-29; until then the box was called
// QRGoBox): the gate scanner device, which works today, and the box that will open the
// barrier, which is in progress (owner, 2026-11-24; the client deck says „În lucru” / "In
// progress"). The command to the barrier will go out only over a secure
// (TLS) connection, which is being prepared, and until then every valid scan answers 503
// (Logistiq apps/dashboard/app/api/gate/validate/route.ts). Built today: the gate scanner device
// validates the check-in, and the gate log keeps every scan by a registered gate device with its
// outcome (an unknown gate or a wrong gate key writes no row). Until 2026-11-24,
// in all 8 languages, the site described the box as working: a relay pulsing the barrier open,
// an HTTPS heartbeat every 30 s, a LAN admin page as the fallback, and in the digital check-in
// page's journey "a scan opens the barrier". The box's design is being redone, so no detail of
// the old one may return.

// "in progress" in each language, as the copy says it.
const IN_PROGRESS: Record<string, RegExp> = {
  ro: /în lucru/i,
  en: /in progress/i,
  de: /in Arbeit/i,
  pl: /w przygotowaniu/i,
  hu: /fejlesztés alatt/i,
  bg: /в процес на разработка/i,
  fr: /en cours de développement/i,
  nl: /in ontwikkeling/i,
};

// The box's own admin page, the fallback each language's copy named until 2026-11-24.
const ADMIN_PAGE: Record<string, RegExp> = {
  ro: /pagina de administrare/i,
  en: /admin page/i,
  de: /Admin-Seite/i,
  pl: /stronie administracyjnej/i,
  hu: /admin oldal/i,
  bg: /административна страница/i,
  fr: /page d'administration/i,
  nl: /beheerpagina/i,
};

// "barrier" in each language.
const BARRIER: Record<string, RegExp> = {
  ro: /barier/i,
  en: /barrier/i,
  de: /Schranke/i,
  pl: /szlaban/i,
  hu: /sorompó/i,
  bg: /бариер/i,
  fr: /barrière/i,
  nl: /slagboom/i,
};

// The box of QRGo Access, as each language's copy names it (the scene's label).
const BOX_LABEL: Record<string, string> = {
  ro: "Cutia QRGo Access",
  en: "QRGo Access box",
  de: "Box von QRGo Access",
  pl: "Moduł QRGo Access",
  hu: "QRGo Access doboz",
  bg: "Кутията на QRGo Access",
  fr: "Boîtier QRGo Access",
  nl: "QRGo Access-box",
};

// Details of the old box design: the heartbeat (hu "életjel"), the MQTT session, the ESP32 and
// the device API's endpoints.
const OLD_DESIGN = /heartbeat|életjel|MQTT|ESP32|\/api\/device/i;

const GATE_PAGE = fileURLToPath(new URL("../components/features/GateAccessShowcase.tsx", import.meta.url));

describe("QRGo Access copy: the barrier opening is in progress", () => {
  it("knows its words in every language", () => {
    for (const words of [IN_PROGRESS, ADMIN_PAGE, BARRIER, BOX_LABEL]) {
      expect(Object.keys(words).sort()).toEqual(Object.keys(translations).sort());
    }
  });

  it("the QRGo Access page and its feature card say opening the barrier is in progress", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      const f = copy.f15Page;
      for (const text of [f.title, f.subtitle, f.coTitle, copy.features.feature15Desc]) {
        expect(text, locale).toMatch(IN_PROGRESS[locale]);
      }
    }
  });

  it("every other line about opening the barrier says it is in progress", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      for (const text of [
        copy.checkinJourney.step3Desc,
        copy.f9Page.b3c,
        copy.f9Page.a1,
        copy.f17Page.s4d,
      ]) {
        expect(text, locale).toMatch(IN_PROGRESS[locale]);
      }
    }
  });

  // Until 2026-11-24 the cloud page (f9Page.b3c, a1) called opening the barrier "the one
  // option that will need equipment" and "the one exception" to nothing being installed,
  // in every language. The gate scanner and the QRGo Self tablet are equipment in use today.
  it("the cloud page does not make the QRGo Access box the only equipment, and names the equipment in use", () => {
    const ONLY =
      /singura opțiune|singura excepție|the one option|the one exception|einzige Option|einzige Ausnahme|jedyna opcja|jedynym wyjątkiem|egyetlen lehetőség|egyetlen kivétel|единствената опция|единственото изключение|seule option|seule exception|enige optie|enige uitzondering/i;
    // "in use today" (until the evening of 2026-11-24) said customers use them; they are
    // available today.
    const IN_USE = /folosite deja|in use today|im Einsatz|w użyciu|már ma működnek|вече се използват|en service|in gebruik/i;
    for (const [locale, copy] of Object.entries(translations)) {
      for (const text of [copy.f9Page.b3c, copy.f9Page.a1]) {
        expect(text.match(ONLY)?.[0], locale).toBeUndefined();
        expect(text.match(IN_USE)?.[0], locale).toBeUndefined();
        expect(text, locale).toMatch(/QRGo Self/);
      }
    }
    expect(translations.en.f9Page.b3c).toMatch(/QRGo Self tablet, available today/);
  });

  // The validate route records a passage once the open command is handed to the broker,
  // acknowledged or not; it cannot know whether the barrier got it (the box sends nothing
  // back). Until 2026-11-24 the gate page's FAQ (f15Page.a4) said "once the open command
  // reaches the barrier" in every language.
  it("a passage is recorded once the open command has gone out, not once it reaches the barrier", () => {
    const REACHES =
      /ajunge la barieră|reaches the barrier|die Schranke erreicht|dotrze do szlabanu|eléri a sorompót|стигне до бариерата|arrivée à la barrière|de slagboom bereikt/i;
    for (const [locale, copy] of Object.entries(translations)) {
      expect(copy.f15Page.a4.match(REACHES)?.[0], locale).toBeUndefined();
      expect(copy.f15Page.a4, locale).toMatch(/broker|брокер|brókernek/i);
    }
    expect(translations.en.f15Page.a4).toMatch(/has gone out to the barrier/);
  });

  // On the QRGo Access page, "in progress" (en) and "în lucru" (ro) say that the box is under
  // development. Until 2026-11-24 the same words named the check-in status that lets a truck
  // in (in_progress); it is now "under way" and "în desfășurare", the dashboard's
  // Romanian label.
  it("the QRGo Access page names the in-progress check-in status apart from under development", () => {
    const STATUS: Record<string, [RegExp, RegExp]> = {
      en: [/assigned or in progress/, /confirmed, assigned or under way/],
      ro: [/alocat sau în lucru/, /confirmat, alocat sau în desfășurare/],
    };
    for (const [locale, [old, now]] of Object.entries(STATUS)) {
      const f = translations[locale as "en" | "ro"].f15Page;
      for (const text of [f.s3d, f.a3]) {
        expect(text, locale).not.toMatch(old);
        expect(text, locale).toMatch(now);
      }
    }
  });

  // German says a product is "in der Betaphase"; until 2026-11-24 the gate page said
  // "in der Beta" three times.
  it("German says the QRGo Access box is in der Betaphase", () => {
    const text = JSON.stringify(translations.de.f15Page);
    expect(text).not.toMatch(/in der Beta\b(?!phase)/);
    expect(text.match(/in der Betaphase/g)?.length).toBe(3);
  });

  // The scene's refused pill shows the gate route's own title in the page's language
  // (Logistiq apps/dashboard/lib/gate-messages.ts statusTitleDenied); until 2026-11-24 pl, hu,
  // fr and nl showed the English one. And the box's label says "in progress" in the same
  // words as the rest of the scene: bg and fr used shorter ones ("в разработка",
  // "en développement").
  it("the QRGo Access scene's labels use the route's refusal title and one in-progress phrase", () => {
    const DENIED: Record<string, string> = {
      ro: "ACCES INTERZIS", en: "ACCESS DENIED", de: "ZUGANG VERWEIGERT", pl: "DOSTĘP ZABRONIONY",
      hu: "HOZZÁFÉRÉS MEGTAGADVA", bg: "ДОСТЪП ОТКАЗАН", fr: "ACCÈS REFUSÉ", nl: "TOEGANG GEWEIGERD",
    };
    expect(Object.keys(DENIED).sort()).toEqual(Object.keys(translations).sort());
    for (const [locale, copy] of Object.entries(translations)) {
      const f = copy.f15Page;
      expect(f.uiDenied, locale).toBe(DENIED[locale]);
      // The box's label names it as QRGo Access's box, in the same words as the copy.
      expect(f.uiRelay, locale).toBe(`${BOX_LABEL[locale]} · ${f.uiInProgress}`);
      expect(f.uiInProgress, locale).toMatch(IN_PROGRESS[locale]);
    }
  });

  // The validate route authenticates the gate and its warehouse's key before it reads the
  // scanned code, and a refusal there writes no row (validate/route.ts, step 1). Until
  // 2026-11-24 the page said "every scan" is logged; it is every scan by a registered gate
  // device.
  it("says the gate log keeps every scan by a registered gate device", () => {
    const REGISTERED: Record<string, string> = {
      ro: "dispozitiv de poartă înregistrat", en: "registered gate device", de: "registrierten Torgeräts",
      pl: "zarejestrowanego urządzenia bramy", hu: "regisztrált kapueszköz", bg: "регистрирано устройство на портала",
      fr: "appareil de portail enregistré", nl: "geregistreerd poortapparaat",
    };
    expect(Object.keys(REGISTERED).sort()).toEqual(Object.keys(translations).sort());
    for (const [locale, copy] of Object.entries(translations)) {
      const f = copy.f15Page;
      for (const [key, text] of Object.entries({ s3d: f.s3d, coBody: f.coBody, a2: f.a2, a4: f.a4 })) {
        expect(text, `${locale}.${key}`).toContain(REGISTERED[locale]);
      }
    }
  });

  it("the digital check-in journey no longer ends in a barrier lift", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      expect(copy.checkinJourney.subtitle, locale).not.toMatch(BARRIER[locale]);
    }
  });

  it("no language promises a detail of the old box design or a LAN admin page", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      const text = JSON.stringify(copy);
      expect(text.match(OLD_DESIGN)?.[0], locale).toBeUndefined();
      expect(text.match(ADMIN_PAGE[locale])?.[0], locale).toBeUndefined();
    }
  });

  it("the QRGo Access page draws no network diagram of the old design", () => {
    expect(readFileSync(GATE_PAGE, "utf8")).not.toMatch(/FeatureSplitSection|GateNetworkArt/);
  });

  // QRGo Access names the scanner that works today as well as the box in progress, so the
  // page's callout names QRGo Access with what is built before it says what is in progress:
  // the brand never reads as a product that is wholly in progress.
  it("the QRGo Access callout names the built gate scanner as QRGo Access before what is in progress", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      const body = copy.f15Page.coBody;
      const progress = body.search(IN_PROGRESS[locale]);
      expect(progress, locale).toBeGreaterThan(-1);
      expect(body.indexOf("QRGo Access"), locale).toBeGreaterThan(-1);
      expect(body.indexOf("QRGo Access"), locale).toBeLessThan(progress);
    }
  });

  it("the feature 15 title names QRGo Access in every language", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      expect(copy.features.feature15Title, locale).toMatch(/\(QRGo Access\)$/);
    }
  });
});
