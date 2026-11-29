import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { TwoOperationArt } from "@/components/features/splitArt";
import { translations } from "@/lib/i18n/translations";
import { locales } from "@/lib/i18n/config";

// Two-operation visits (Logistiq phase 1b, released 2026-11-24): one truck unloads, then loads,
// in the same visit. The dock page (f2) explains it in a split section with a static diagram and a
// FAQ entry; the yard page (f13) says how the map shows it. Every quote is the product's own text
// in that language, on Logistiq origin/main:
//   - apps/dashboard/messages/<l>.json twoOperation: question.title („The same ramp for loading
//     too?”), words.sameRamp / otherRamp / loadingRamp / moveToLoading, undo.button
//     („Undo ({minutes} min left)”), chip.next („next: {trucks}”, the turn order under the
//     loading ramp on the yard map), badge.waiting, legPrompt.title;
//   - apps/driver/messages/<l>.json twoOperation.lineAfterLeg („Unloading finished. Go to {ramp}
//     for loading.”) and status.whatToDo: QRGo Web, formal in Romanian;
//   - the undo window is 10 minutes (packages/shared/src/two-operation-visits HOLD_MS = 600 000).
// The Integration API mirrors it (POST …/loading-plan, POST and DELETE …/unloading-completed).
const PLATE = "CJ 24 QRG";

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

describe("two-operation visits (f2, f13)", () => {
  it.each(locales)("the diagram quotes the product's words, filled in, in %s", (locale) => {
    const d = translations[locale].dockPage;
    expect(d.twoUiUndo).toContain("{minutes}");
    expect(d.twoUiNext).toContain("{trucks}");
    expect(d.twoUiDriver).toContain("{ramp}");
    const html = renderToString(<TwoOperationArt t={translations[locale]} />);
    for (const text of [
      d.twoUiQuestion,
      d.twoUiSame,
      d.twoUiOther,
      d.twoUiLoadingRamp,
      d.twoUiMove,
      d.twoUiUndo.replace("{minutes}", "10"),
      d.twoUiNext.replace("{trucks}", PLATE),
      d.twoUiWhatToDo,
      d.twoUiDriver.replace("{ramp}", d.twoUiRampB),
    ]) {
      expect(html, `${locale}: ${text}`).toContain(`>${escape(text)}<`);
    }
    // no placeholder reaches the page, and the diagram is decoration for screen readers
    expect(html).not.toMatch(/\{(minutes|trucks|ramp)\}/);
    expect(html).toMatch(/^<div[^>]*aria-hidden="true"/);
  });

  it.each(locales)("the section and the FAQ say what the code does in %s", (locale) => {
    const d = translations[locale].dockPage;
    const y = translations[locale].ymsPage;
    // the question, the step and the 10-minute undo, in the section and in the answer
    for (const text of [d.twoBody, d.a6]) {
      expect(text, locale).toContain(d.twoUiQuestion);
      expect(text, locale).toContain(d.twoUiOther);
      expect(text, locale).toContain(d.twoUiMove);
      expect(text, locale).toMatch(/\b10\b/);
      expect(text, locale).toContain("QRGo Web");
    }
    // the driver's line, as QRGo Web writes it, with the diagram's loading ramp
    expect(d.a6, locale).toContain(d.twoUiDriver.replace("{ramp}", d.twoUiRampB));
    // the yard map: the waiting marker names the ramp; the drag asks first
    expect(y.a5.length, locale).toBeGreaterThan(200);
    expect(y.q5, locale).not.toBe("");
  });

  it("speaks to the driver formally in Romanian", () => {
    const d = translations.ro.dockPage;
    expect(d.twoUiDriver).toBe("Descărcarea s-a terminat. Mergeți la {ramp} pentru încărcare.");
    expect(d.twoUiWhatToDo).toBe("Ce trebuie să faceți");
    expect(d.a6).toContain("„Descărcarea s-a terminat. Mergeți la Rampa 7 pentru încărcare.”");
  });

  it("names the planned ramp as planned, never reserved, in English", () => {
    const d = translations.en.dockPage;
    expect(d.twoBody).toMatch(/planned, not reserved/);
    expect(d.a6).toMatch(/A planned ramp is not reserved/);
    expect(d.a6).toMatch(/in the order they finished unloading/);
    expect(translations.en.ymsPage.a5).toContain("\"Unloaded · waiting for Dock 7\"");
    expect(translations.en.ymsPage.a5).toContain("\"Is the unloading finished?\"");
  });
});
