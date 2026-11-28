import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { translations } from "@/lib/i18n/translations";
import { GeofenceScene } from "./GeofenceScene";
import {
  BAYS, BAY_INDEX, CAB_BOX, DRIVE_MS, ENTRANCE_FLARE, GATE_OPEN, LANE_Y, POSE_PARKED, POSE_START, TRAILER_BOX,
  bodyTransform, driveSamples, fixMs, insidePolygon, phoneOf, poseAt, type Pose,
} from "./geofenceDrive";

// GeofenceScene's yard polygon
const V = [{ x: 150, y: 110 }, { x: 500, y: 96 }, { x: 520, y: 330 }, { x: 166, y: 348 }];

type Box = { x0: number; x1: number; half: number };
// the outline of one body, every unit along its sides
function outline(p: Pose, which: "cab" | "trailer", b: Box) {
  const r = (p[which] * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const pts: { x: number; y: number }[] = [];
  const at = (lx: number, ly: number) => pts.push({ x: p.x + c * lx - s * ly, y: p.y + s * lx + c * ly });
  for (let lx = b.x0; lx <= b.x1; lx += 1) { at(lx, -b.half); at(lx, b.half); }
  for (let ly = -b.half; ly <= b.half; ly += 1) { at(b.x0, ly); at(b.x1, ly); }
  return pts;
}
const bodies = (p: Pose) => [...outline(p, "cab", CAB_BOX), ...outline(p, "trailer", TRAILER_BOX)];

describe("geofence truck drive", () => {
  it("starts off the map, heading east in its lane, as exact numbers (the server frame)", () => {
    expect(POSE_START).toEqual({ x: -84, y: LANE_Y, cab: 0, trailer: 0 });
    expect(poseAt(0)).toEqual(POSE_START);
    // the whole rig is left of the map's clip (x=2)
    for (const q of bodies(POSE_START)) expect(q.x).toBeLessThan(2);
    expect(bodyTransform(POSE_START, "cab")).toBe("translate(-84.00 420.00) rotate(0.00)");
  });

  it("never snaps its heading: at 60 fps no body turns more than 2.5 degrees a frame", () => {
    let prev = poseAt(0), maxCab = 0, maxTrailer = 0;
    for (let t = 1000 / 60; t <= DRIVE_MS + 50; t += 1000 / 60) {
      const p = poseAt(t);
      maxCab = Math.max(maxCab, Math.abs(p.cab - prev.cab));
      maxTrailer = Math.max(maxTrailer, Math.abs(p.trailer - prev.trailer));
      prev = p;
    }
    expect(maxCab).toBeLessThan(2.5);
    expect(maxTrailer).toBeLessThan(2.5);
  });

  it("eases: it slows for each turn and comes to a soft stop", () => {
    const S = driveSamples();
    const speedAt = (i: number) => Math.hypot(S[i + 1].pose.x - S[i].pose.x, S[i + 1].pose.y - S[i].pose.y) / ((S[i + 1].t - S[i].t) / 1000);
    const cruise = speedAt(10);
    const inTurn = S.findIndex((s) => s.pose.cab < -45); // middle of the turn into the gate
    expect(speedAt(inTurn)).toBeLessThan(cruise * 0.45);
    // the last half second covers only a few units: no stop from speed
    const last = poseAt(DRIVE_MS - 500);
    expect(Math.hypot(last.x - POSE_PARKED.x, last.y - POSE_PARKED.y)).toBeLessThan(10);
  });

  it("keeps a towed trailer: it lags in the turns and is straight when parked", () => {
    const maxArticulation = Math.max(...driveSamples().map((s) => Math.abs(s.pose.cab - s.pose.trailer)));
    expect(maxArticulation).toBeGreaterThan(20);
    expect(maxArticulation).toBeLessThan(60);
    expect(POSE_PARKED.trailer).toBeCloseTo(POSE_PARKED.cab, 6);
  });

  it("ends straight and centred in its bay", () => {
    const y0 = BAYS.ys[BAY_INDEX], y1 = BAYS.ys[BAY_INDEX + 1];
    expect(POSE_PARKED.cab).toBeCloseTo(-180, 6);
    expect(POSE_PARKED.y).toBeCloseTo((y0 + y1) / 2, 6);
    const pts = bodies(POSE_PARKED);
    const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y);
    // centred along the bay too (within half a unit)
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo((BAYS.x0 + BAYS.x1) / 2, 0);
    expect(Math.min(...xs)).toBeGreaterThan(BAYS.x0);
    expect(Math.max(...xs)).toBeLessThan(BAYS.x1);
    expect(Math.min(...ys)).toBeGreaterThan(y0);
    expect(Math.max(...ys)).toBeLessThan(y1);
  });

  it("stays on the asphalt into the gate and between the gate posts", () => {
    const r = ENTRANCE_FLARE;
    for (const { pose } of driveSamples()) {
      for (const q of bodies(pose)) {
        // through the gate: inside the opening between the posts
        if (q.y >= GATE_OPEN.y0 && q.y <= GATE_OPEN.y1) {
          expect(q.x).toBeGreaterThan(GATE_OPEN.x0);
          expect(q.x).toBeLessThan(GATE_OPEN.x1);
        }
        // the entrance's mouth, between the gate and the road: on the spur or its flares
        if (q.y > GATE_OPEN.y1 && q.y < 396) {
          const onSpur = q.x >= 288 && q.x <= 320;
          const flare = (cx: number) => Math.abs(q.x - cx) <= r && q.y >= 396 - r && Math.hypot(q.x - cx, q.y - (396 - r)) >= r;
          expect(onSpur || flare(288 - r) || flare(320 + r), `(${q.x.toFixed(1)}, ${q.y.toFixed(1)})`).toBe(true);
        }
      }
    }
  });

  it("is detected when the phone has really crossed into the zone, through the gate", () => {
    const t = fixMs(V, 300);
    expect(t).toBeGreaterThan(0);
    expect(t).toBeLessThan(DRIVE_MS);
    const ph = phoneOf(poseAt(t));
    expect(insidePolygon(ph, V)).toBe(true);
    expect(ph.x).toBeCloseTo(306, 6);
    expect(ph.y).toBeLessThanOrEqual(300);
    expect(ph.y).toBeGreaterThan(296);
    // the phone crossed the polygon's edge less than a second before the fix
    const crossed = driveSamples().find((s) => insidePolygon(phoneOf(s.pose), V))!;
    expect(crossed.t).toBeLessThan(t);
    expect(t - crossed.t).toBeLessThan(1000);
    expect(insidePolygon(phoneOf(poseAt(crossed.t - 50)), V)).toBe(false);
  });

  it("renders the start pose on the server (no time or drive in the first render)", () => {
    const html = renderToString(createElement(GeofenceScene, { t: translations.en, locale: "en" }));
    expect(html).toContain('transform="translate(-84.00 420.00) rotate(0.00)"');
  });
});
