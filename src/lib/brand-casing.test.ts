import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { translations } from "@/lib/i18n/translations";

// The driver brand is written QRGo (QRGo Driver, QRGo Self, QRGo Access), never in capitals
// (owner, 2026-11-09). Until then 400 strings in translations.ts and the text drawn inside
// the feature scenes used the capitalised form. The logo artwork (public/qrgo.svg,
// public/og-image.png) is outlines and pixels, not text, so this test cannot see it.
// QRGODriverSection is a component name, not copy.
const CAPS = /QRGO(?!DriverSection)/;

// The gate product is QRGo Access, two words, a capital A (owner, 2026-11-29): the gate
// scanner and the box that will open the barrier. Until then the site called the box
// "QRGoBox" (and, until audit A16 the same day, sometimes "QRGo Box"); neither name may come
// back, in any language's copy or in any source file under src/ (its comments included).
// A code identifier that only starts with the old name (a QRGoBoxSomething) and the
// lower-case file names (qrgobox-copy.test.ts) are not the brand.
const OLD_BOX = /\bQRGo\s*Box\b/;
// Any spelling of the new name: QRGO ACCESS, Qrgo access, QRGoAccess, QRGo-Access…
const ANY_ACCESS = /qrgo[\s-]*access/gi;

const SRC = fileURLToPath(new URL("..", import.meta.url));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(tsx?|css)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe("brand casing", () => {
  it("no language's copy writes the brand in capitals", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      expect(JSON.stringify(copy).match(CAPS)?.[0], locale).toBeUndefined();
    }
  });

  it("no language and no source file names the gate box QRGoBox or QRGo Box", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      expect(JSON.stringify(copy).match(OLD_BOX)?.[0], locale).toBeUndefined();
    }
    expect(sourceFiles(SRC).filter((file) => OLD_BOX.test(readFileSync(file, "utf8")))).toEqual([]);
  });

  it("writes QRGo Access with its own casing, in every language and source file", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      const text = JSON.stringify(copy);
      expect(text, locale).toContain("QRGo Access");
      expect((text.match(ANY_ACCESS) ?? []).filter((m) => m !== "QRGo Access"), locale).toEqual([]);
    }
    for (const file of sourceFiles(SRC)) {
      const found = readFileSync(file, "utf8").match(ANY_ACCESS) ?? [];
      expect(found.filter((m) => m !== "QRGo Access"), file).toEqual([]);
    }
  });

  it("no source file under src/ writes the brand in capitals", () => {
    const offenders = sourceFiles(SRC).filter((file) => CAPS.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
});
