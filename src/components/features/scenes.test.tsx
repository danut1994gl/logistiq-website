import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToString } from "react-dom/server";
import { IntegrationsScene } from "@/components/features/IntegrationsScene";
import { CloudScene } from "@/components/features/CloudScene";
import { GateAccessScene } from "@/components/features/GateAccessScene";
import { CheckinJourneyScene } from "@/components/features/CheckinJourneyScene";
import { MultiLanguageScene } from "@/components/features/MultiLanguageScene";
import { AccessControlScene } from "@/components/features/AccessControlScene";
import { translations } from "@/lib/i18n/translations";
import { locales } from "@/lib/i18n/config";

// The feature scenes draw only what works today. Opening the barrier on a valid scan, with
// QRGo Access, is in progress (owner, 2026-11-24; qrgobox-copy.test.ts), so no scene lifts a
// barrier as if it were live.

// React escapes text the same way in every scene; compare against the escaped label.
const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

describe("integrations scene (f16)", () => {
  // Until 2026-11-24 the gate node, a barrier and a reader box, was labelled "Integration API"
  // in every language and its barrier was drawn lifted. The Integration API is the edge to the
  // warehouse's TMS, WMS and ERP on the right, which the API tag marks.
  it.each(locales)("labels the gate node as the gate scanner and draws its barrier down in %s", (locale) => {
    const f = translations[locale].f16Page;
    const html = renderToString(<IntegrationsScene t={translations[locale]} />);
    expect(html).toContain(`>${escape(f.uiGateScanner)}</text>`);
    expect(html).not.toMatch(/rotate\(/);
    expect(html).toContain(">API</text>");
  });

  // Until 2026-11-28 the map was two columns: the gate scanner, the warehouse portal and the
  // QRGo Driver apps on the left, TMS, WMS and ERP on the right. It is now a wheel of eight
  // spokes: QRGo Self above the cloud, the carrier portal below it, the rest mirrored.
  // Two geometries of the same wheel: wide from 640 px up, tall on a phone (both 2026-11-28).
  const HUBS = { ix16: { x: 600, y: 380 }, ix16t: { x: 400, y: 500 } } as const;
  it.each(locales)("draws a wheel with QRGo Self above the cloud and the carrier portal below in %s", (locale) => {
    const f = translations[locale].f16Page;
    const html = renderToString(<IntegrationsScene t={translations[locale]} />);
    for (const [id, hub] of Object.entries(HUBS)) {
      const start = html.indexOf(`data-layout="${id}"`);
      expect(start, id).toBeGreaterThan(-1);
      // up to the next geometry (the drawing nests <svg>s, the iOS mark among them)
      const next = html.indexOf("data-layout=", start + 1);
      const svg = html.slice(start, next < 0 ? undefined : next);
      const label = (l: string) => {
        const esc = escape(l).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const m = new RegExp(`<text x="([\\d.]+)" y="([\\d.]+)"[^>]*>${esc}</text>`).exec(svg);
        expect(m, `${locale} ${id}: ${l}`).not.toBeNull();
        return { x: Number(m![1]), y: Number(m![2]) };
      };
      const self = label(f.uiSelf), carriers = label(f.uiCarrierPortal);
      const access = label(f.uiGateScanner), portal = label(f.uiCarrier), driver = label(f.uiRealtime);
      expect(self.x).toBe(hub.x);
      expect(carriers.x).toBe(hub.x);
      expect(self.y).toBeLessThan(hub.y);
      expect(carriers.y).toBeGreaterThan(hub.y);
      for (const left of [access, portal, driver]) expect(left.x).toBeLessThan(hub.x);
      expect(access.y).toBeLessThan(portal.y);
      expect(portal.y).toBeLessThan(driver.y);
      // every spoke, extended, passes through the hub's centre
      const lines = [...svg.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
      expect(lines).toHaveLength(8);
      for (const [x1, y1, x2, y2] of lines) {
        const cross = (x2 - x1) * (hub.y - y1) - (y2 - y1) * (hub.x - x1);
        expect(Math.abs(cross) / Math.hypot(x2 - x1, y2 - y1)).toBeLessThan(0.5);
      }
    }
    // only one geometry shows at a time
    expect(html).toContain('class="absolute inset-0 p-[2cqw] select-none [container-type:size] items-center justify-center hidden sm:flex"');
    expect(html).toContain('class="absolute inset-0 p-[2cqw] select-none [container-type:size] items-center justify-center flex sm:hidden"');
  });
});

describe("QRGo Access scene (f15)", () => {
  // Until 2026-11-24 the scene's first frame, which the server renders and reduced motion
  // keeps, was ACCESS GRANTED with the barrier lifted, a ramp box on the terminal and the
  // driver's "Entry" row lit; its loop sent the command on, pulsed a relay and lifted the
  // barrier. Today a valid scan is answered 503 and logged as refused ("Gate did not
  // respond"): the scene stops at the validated check-in and marks the rest in progress.
  it.each(locales)("first draws a validated check-in at a closed barrier, the rest in progress, in %s", (locale) => {
    const f = translations[locale].f15Page;
    const html = renderToString(<GateAccessScene t={translations[locale]} locale={locale} />);
    expect(html).toContain(escape(f.uiValidated));
    expect(html).not.toContain(escape(f.uiDenied));
    expect(html).not.toMatch(/rotate\(/);
    expect(html).not.toContain("#7B1FA2"); // the purple ramp box of a granted answer
    // The box's label, "QRGo Access box · in progress", puts its status on a line of its own.
    const box = f.uiRelay.slice(0, f.uiRelay.length - f.uiInProgress.length);
    expect(`${box}${f.uiInProgress}`).toBe(f.uiRelay);
    expect(html).toContain(`${escape(box)}<span class="block">${escape(f.uiInProgress)}</span>`);
    const marks = html.split(escape(f.uiInProgress)).length - 1;
    expect(marks).toBeGreaterThanOrEqual(3); // the box, the timeline row and the barrier
    expect(html).toContain(escape(f.uiTimeline));
  });
});

describe("digital check-in journey scene", () => {
  // Step 3 says the scanner validates the check-in and opening the barrier on that scan is
  // in progress (checkinJourney.step3Desc). Until 2026-11-24 the scene's barrier lifted as
  // the truck left the scanner, and its base state, the reduced-motion frame, was lifted;
  // later that day it stayed down and the hero truck drove across it on its way to dock 12.
  // Scene 3 now draws no barrier: the scanner and the booth tell the story.
  const CSS = readFileSync(fileURLToPath(new URL("../../app/globals.css", import.meta.url)), "utf8");

  it("has no rule or animation for a barrier", () => {
    expect(CSS).not.toMatch(/\.cj2-barrier|@keyframes cj2-barrier/);
  });

  it("draws no barrier, post or arm, in scene 3", () => {
    const html = renderToString(<CheckinJourneyScene dockLabel="DOCK 12" scanLine1="Scan" scanLine2="to check in" />);
    expect(html).not.toContain('<g transform="translate(720 300)">'); // the arm
    expect(html).not.toContain('x="714"'); // its post
    expect(html).not.toMatch(/rotate\(/);
    expect(html).toContain('class="cj2-truck3"');
    expect(html).toContain('class="cj2-gatephone"'); // the scanner's tap stays
  });
});

describe("multi-language scene (f7)", () => {
  // The dashboard has the same twelve languages as the driver web. Until 2026-11-24 the
  // dispatcher panel drew a two-state RO/EN toggle, from when it had only those two.
  it.each(locales)("gives the dispatcher panel a Romanian chip among twelve, not an RO/EN toggle, in %s", (locale) => {
    const html = renderToString(<MultiLanguageScene t={translations[locale]} />);
    expect(html).toContain(">RO</span>");
    expect(html).toContain(">+11</span>");
    expect(html).not.toContain(">EN</span>");
  });
});

describe("access-control scene (f17)", () => {
  // The scene's three capability rows light up with the departments ticked. Until
  // 2026-11-24 they were labelled with unrelated strings: "Warehouse manager", "Office ·
  // department flag" and "One warehouse".
  it.each(locales)("labels its capability rows by what they unlock in %s", (locale) => {
    const f = translations[locale].f17Page;
    const html = renderToString(<AccessControlScene t={translations[locale]} locale={locale} />);
    for (const label of [f.mxCap4, f.uiBookings, f.uiGates]) {
      expect(html).toContain(`>${escape(label)}</span>`);
    }
    expect(html).not.toContain(`>${escape(f.mxRole1)}</span>`);
  });
});

describe("scene CSS", () => {
  // The white-label page's scene drew a gate call to the box (a POST up the wire, the 200 down,
  // then "the barrier lifts") and a controller LED that "heartbeats to
  // /api/device/heartbeat", the old box design. The scene stopped drawing it, and until
  // 2026-11-25 its rules (.wl8-up, .wl8-down, .wl8-led) stayed in globals.css.
  const CSS = readFileSync(fileURLToPath(new URL("../../app/globals.css", import.meta.url)), "utf8");

  it("keeps no rule of the white-label scene's old gate call", () => {
    expect(CSS).not.toMatch(/\.wl8-|@keyframes wl8-|heartbeat/);
  });

  // The QRGo Access scene carried four class names no stylesheet ever defined (ga15-packet,
  // -qrpop, -sweep, -tick); they went on 2026-11-25. Its ga15- ids are SVG gradients its
  // truck uses through url(#…), and those must stay defined.
  it("leaves the QRGo Access scene no class name without a rule, and every gradient it uses defined", () => {
    const SCENE = readFileSync(fileURLToPath(new URL("./GateAccessScene.tsx", import.meta.url)), "utf8");
    expect(SCENE).not.toMatch(/ga15-(packet|qrpop|sweep|tick)/);
    for (const [, id] of SCENE.matchAll(/url\(#(ga15-[a-z]+)\)/g)) {
      expect(SCENE).toContain(`id="${id}"`);
    }
  });
});

describe("cloud scene (f9)", () => {
  // Every warehouse has a QRGo Self tablet linked to it for good, warehouse 2 two (owner,
  // 2026-11-28): five tablets, each waiting with its QR code in the server's frame.
  it.each(locales)("links a QRGo Self tablet to every warehouse, two to warehouse 2, in %s", (locale) => {
    const f = translations[locale].f9Page;
    const html = renderToString(<CloudScene t={translations[locale]} />);
    expect(html.split(`>${escape(f.uiSelf)}</text>`).length - 1).toBe(5);
    // the tablets' links: solid, vertical, from each tablet up to its warehouse's card
    const links = [...html.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="#3b82f6"/g)].map((m) => m.slice(1).map(Number));
    expect(links).toHaveLength(5);
    for (const [x1, , x2] of links) expect(x1).toBe(x2);
    expect(links.filter(([x]) => x > 600 && x < 1200).length).toBe(3); // warehouses 2 (two) and 4 on the right
  });
});

describe("driver instructions scene (f10)", () => {
  // The ramp step shows renderDriverInstructions' own output (Logistiq packages/shared, the
  // catalog's standard preset for Dock 4 and refrigerated for Dock 7), one row per group,
  // and the driver web's and dashboard's own labels (owner, 2026-11-28).
  const GROUPS = ["arrival", "vehicle", "operation", "ppe", "site_rules", "cargo_docs", "departure"];
  it.each(locales)("carries two real per-ramp instruction sets, with warnings, in %s", (locale) => {
    const f = translations[locale].f10Page;
    for (const set of [f.rampSetA, f.rampSetB]) {
      for (const line of set) expect(GROUPS, `${locale} ${line.g}`).toContain(line.g);
      expect(set.some((line) => line.s.some((seg) => seg.w)), locale).toBe(true);
    }
    expect(f.rampSetB.some((line) => line.g === "cargo_docs"), locale).toBe(true); // the reefer's seal and temperature
    expect(f.goToRamp).toContain("{rampName}");
    expect(f.uiAcceptedAt).toContain("{time}");
    expect(f.uiAcceptedApp).toContain("{time}");
    expect(f.uiFromDept).toContain("{name}");
  });
});
