import { describe, it, expect } from "vitest";
import { translations } from "@/lib/i18n/translations";
import { locales, type Locale } from "@/lib/i18n/config";

// The yard access page (f15). Until 2026-11-28 it read as all "in progress": only the barrier's
// opening is (qrgobox-copy.test.ts), while the gates system works today. In Logistiq an operator
// sends a truck to an entry, exit or bidirectional gate ("Send to Gate", yard.drawer.sendToGate),
// the driver is told which gate and which way (checkin-texts.ts gate_entry, gate_exit), the
// warehouse says where drivers check in (settings.warehouse.gates.checkinLocation), a completed
// visit can be sent to the exit gate (yard.drawer.completeAndSendToExit), and the scanner
// answers in the check-in's language (lib/gate-messages.ts). The labels are the dashboard's own.
const LABELS: Record<Locale, [string, string, string]> = {
  ro: ["Trimite la Poartă", "Trimite și la poarta de ieșire", "Unde se face check-in-ul"],
  en: ["Send to Gate", "Also send to the exit gate", "Where drivers check in"],
  de: ["Zum Tor senden", "Auch zum Ausfahrtstor senden", "Wo die Fahrer einchecken"],
  pl: ["Wyślij do bramy", "Wyślij też do bramy wyjazdowej", "Gdzie odbywa się odprawa kierowców"],
  hu: ["Küldés kapuhoz", "Küldés a kihajtó kapuhoz is", "Hol jelentkeznek be a sofőrök"],
  bg: ["Изпрати до врата", "Изпрати и до изходната врата", "Къде се прави чекирането"],
  fr: ["Envoyer au portail", "Envoyer aussi au portail de sortie", "Où les chauffeurs s'enregistrent"],
  nl: ["Naar poort sturen", "Ook naar de uitgangspoort sturen", "Waar chauffeurs inchecken"],
};

describe("yard gates copy (f15)", () => {
  it.each(locales)("names what works at the gate today by the dashboard's labels in %s", (locale) => {
    const f = translations[locale].f15Page;
    for (const label of LABELS[locale]) expect(f.a5).toContain(label);
  });
});
