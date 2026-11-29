import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { translations } from "@/lib/i18n/translations";

// The driver brand is written QRGo (QRGo Driver, QRGo Self, QRGoBox), never in capitals
// (owner, 2026-11-09). Until then 400 strings in translations.ts and the text drawn inside
// the feature scenes used the capitalised form. The logo artwork (public/qrgo.svg,
// public/og-image.png) is outlines and pixels, not text, so this test cannot see it.
// QRGODriverSection is a component name, not copy.
const CAPS = /QRGO(?!DriverSection)/;

// The gate box is one word, QRGoBox, as logistiq.cloud names it (Settings tab and page
// "QRGoBox", "QRGoBox Management", every device string; Logistiq apps/dashboard/messages,
// whose own brand-casing test lists QRGoBox). The deck and a few dashboard strings write
// "QRGo Box"; the site keeps the product's main spelling everywhere (audit A16, 2026-11-29).
const SPLIT_BOX = /QRGo\s+Box/i;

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

  it("writes the gate box as one word, QRGoBox, in every language and source file", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      expect(JSON.stringify(copy).match(SPLIT_BOX)?.[0], locale).toBeUndefined();
    }
    expect(sourceFiles(SRC).filter((file) => SPLIT_BOX.test(readFileSync(file, "utf8")))).toEqual([]);
  });

  it("no source file under src/ writes the brand in capitals", () => {
    const offenders = sourceFiles(SRC).filter((file) => CAPS.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
});
