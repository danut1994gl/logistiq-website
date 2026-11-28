// The geofence scene's truck drive (feature 12), precomputed once at module load.
//
// A tractor-trailer comes along the road in its own lane, brakes for the left
// turn, swings through the yard entrance on a smooth curve, rolls up the yard,
// and pulls forward into a parking bay, ending straight and centred in it.
//
// How it moves like a real one:
//  - The path is the tractor's fifth wheel (over its rear axle). Straight runs are
//    joined by turns whose curvature rises from zero and falls back to zero
//    (k(u) ~ 1 - cos 2*pi*u), so the heading never snaps and the steering never
//    jerks the way a circle glued to a straight line does.
//  - The trailer is towed, not glued on: its heading follows the tractor with the
//    standard single-trailer kinematics, dTheta/ds = sin(theta_tractor -
//    theta_trailer) / L. That is what makes a turn "wide": the trailer cuts inside
//    and lags out of the corner. Over the last metres into the bay the trailer is
//    eased onto the tractor's axis (a driver's final straightening), so it parks
//    straight.
//  - Speed is planned along the path: cruise on the road, braking before each
//    turn, a slow roll through the turns, then a soft stop whose deceleration
//    fades out at the end (no robot motion, no jolt).
//
// Everything here is pure math on constants, so it is the same on every run; the
// scene only ever renders the exact start pose on the server.

export type Pt = { x: number; y: number };
export type Pose = {
  /** fifth wheel (hitch), in map units */
  x: number;
  y: number;
  /** tractor heading, degrees, SVG rotate() convention (y down; 0 = east, -90 = north) */
  cab: number;
  /** trailer heading, same convention */
  trailer: number;
};

// ---- truck geometry, in the truck's own frame (x forward, origin = hitch) ----
export const TRAILER_BOX = { x0: -38, x1: -2, half: 9 };
export const CAB_BOX = { x0: 2, x1: 18, half: 8.5 };
/** hitch -> trailer axle group */
const TRAILER_L = 29;
/** where the driver's phone sits: in the cab, ahead of the hitch */
export const PHONE_AHEAD = 10;

// ---- the map this drive is laid on (GeofenceScene's own coordinates) ----
/** the bottom road's eastbound (right-hand) lane */
export const LANE_Y = 420;
/** centre line of the yard entrance (posts at 284-289 and 319-324) */
export const GATE_X = 306;
export const GATE_OPEN = { x0: 289, x1: 319, y0: 334, y1: 346 };
/** the entrance's flared mouth (the spur road meets the bottom road's top edge,
 *  y=396, between x=288 and x=320): a trailer cuts inside a left turn, so a real
 *  yard entrance rounds its corners off. Radius, in map units. */
export const ENTRANCE_FLARE = 14;
/** parking bays: nose-in from the aisle, stacked north to south */
export const BAYS = { x0: 192, x1: 256, ys: [120, 150, 180, 210, 240, 270, 300] };
/** the bay the truck takes (index into the gaps between BAYS.ys) */
export const BAY_INDEX = 3;
const BAY_Y = (BAYS.ys[BAY_INDEX] + BAYS.ys[BAY_INDEX + 1]) / 2;
/** the truck, nose-in, centred in the bay */
// (heading west, the truck's local -x points east: its middle sits east of the hitch)
const PARK_X = (BAYS.x0 + BAYS.x1) / 2 + (TRAILER_BOX.x0 + CAB_BOX.x1) / 2;

const START: Pt = { x: -84, y: LANE_Y };
const ROUTE: { corner: Pt; turnLen: number }[] = [
  { corner: { x: GATE_X, y: LANE_Y }, turnLen: 96 }, // east -> north, through the gate
  { corner: { x: GATE_X, y: BAY_Y }, turnLen: 86 }, // north -> west, into the bay
];
const END: Pt = { x: PARK_X, y: BAY_Y };

const DS = 0.5;
const speeds = {
  cruise: 168, // units/s on the road
  turn1: 58,
  aisle: 74,
  turn2: 46,
  accel: 62, // units/s^2
  decel: 92,
  decelEnd: 22, // the brake eased off over the last few units
  easeOff: 26,
};

function turnShape(len: number, dTheta: number) {
  // integrate the turn once to know how far it carries along its in/out legs
  const n = Math.round(len / DS);
  let x = 0, y = 0;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const th = dTheta * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI));
    x += Math.cos(th) * DS * (len / (n * DS));
    y += Math.sin(th) * DS * (len / (n * DS));
  }
  return { along: x, side: y };
}

type Sample = { x: number; y: number; th: number; s: number };

function buildPath() {
  const out: Sample[] = [];
  let s = 0;
  let p: Pt = { ...START };
  let th = 0;
  const pushStraight = (to: Pt) => {
    const dx = to.x - p.x, dy = to.y - p.y;
    const len = Math.hypot(dx, dy);
    const n = Math.max(1, Math.round(len / DS));
    for (let i = out.length ? 1 : 0; i <= n; i++) {
      const k = i / n;
      out.push({ x: p.x + dx * k, y: p.y + dy * k, th, s: s + len * k });
    }
    s += len;
    p = { ...to };
  };
  const turns: { s0: number; s1: number }[] = [];
  for (let r = 0; r < ROUTE.length; r++) {
    const { corner, turnLen } = ROUTE[r];
    const next = r + 1 < ROUTE.length ? ROUTE[r + 1].corner : END;
    const inA = Math.atan2(corner.y - p.y, corner.x - p.x);
    const outA = Math.atan2(next.y - corner.y, next.x - corner.x);
    let d = outA - inA;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    const { along } = turnShape(turnLen, d);
    // a symmetric 90-degree turn carries the same distance along both legs
    const D = along;
    pushStraight({ x: corner.x - Math.cos(inA) * D, y: corner.y - Math.sin(inA) * D });
    const n = Math.round(turnLen / DS);
    const ds = turnLen / n;
    const th0 = th;
    const s0 = s;
    let x = p.x, y = p.y;
    for (let i = 1; i <= n; i++) {
      const um = (i - 0.5) / n;
      const thm = th0 + d * (um - Math.sin(2 * Math.PI * um) / (2 * Math.PI));
      x += Math.cos(thm) * ds;
      y += Math.sin(thm) * ds;
      const u = i / n;
      out.push({ x, y, th: th0 + d * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI)), s: s0 + ds * i });
    }
    th = th0 + d;
    s = s0 + turnLen;
    // land exactly on the outgoing leg (the integration is good to ~1e-6)
    p = { x: corner.x + Math.cos(outA) * D, y: corner.y + Math.sin(outA) * D };
    out[out.length - 1].x = p.x;
    out[out.length - 1].y = p.y;
    turns.push({ s0, s1: s });
  }
  pushStraight(END);
  return { samples: out, turns, length: s };
}

function smoothstep(a: number, b: number, v: number) {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

function build() {
  const { samples, turns, length } = buildPath();

  // ---- the towed trailer ----
  const trailer: number[] = new Array(samples.length);
  trailer[0] = samples[0].th;
  for (let i = 1; i < samples.length; i++) {
    const ds = samples[i].s - samples[i - 1].s;
    const thc = (samples[i].th + samples[i - 1].th) / 2;
    const t = trailer[i - 1];
    trailer[i] = t + (ds * Math.sin(thc - t)) / TRAILER_L;
  }
  // the final straightening: ease the trailer onto the tractor's axis over the
  // last stretch into the bay
  const straightFrom = turns[turns.length - 1].s1 - 14;
  for (let i = 0; i < samples.length; i++) {
    const k = smoothstep(straightFrom, length - 4, samples[i].s);
    trailer[i] = trailer[i] + (samples[i].th - trailer[i]) * k;
  }

  // ---- the speed plan ----
  const lim = samples.map(({ s }) => {
    const [t1, t2] = turns;
    if (s < t1.s0) return speeds.cruise;
    if (s <= t1.s1) return speeds.turn1;
    if (s < t2.s0) return speeds.aisle;
    return speeds.turn2;
  });
  const v = lim.slice();
  // forward pass: it can only speed up so fast
  for (let i = 1; i < v.length; i++) {
    const ds = samples[i].s - samples[i - 1].s;
    v[i] = Math.min(v[i], Math.sqrt(v[i - 1] * v[i - 1] + 2 * speeds.accel * ds));
  }
  // backward pass: it brakes in time for every turn and for the stop, easing
  // off the brake over the last few units
  v[v.length - 1] = 0;
  for (let i = v.length - 2; i >= 0; i--) {
    const ds = samples[i + 1].s - samples[i].s;
    const rem = length - samples[i].s;
    const a = speeds.decelEnd + (speeds.decel - speeds.decelEnd) * Math.min(1, rem / speeds.easeOff);
    v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * a * ds));
  }
  // soften the corners of the plan (the moment the brake goes on or off)
  // (a centred moving average whose window shrinks at both ends, so the
  // entry speed and the final stop are kept exactly)
  const win = 24;
  const sm = v.map((_, i) => {
    const w = Math.min(win, i, v.length - 1 - i);
    let acc = 0;
    for (let j = i - w; j <= i + w; j++) acc += v[j];
    return acc / (2 * w + 1);
  });

  const tMs: number[] = new Array(samples.length);
  tMs[0] = 0;
  for (let i = 1; i < samples.length; i++) {
    const ds = samples[i].s - samples[i - 1].s;
    tMs[i] = tMs[i - 1] + (2 * ds) / Math.max(1e-6, sm[i] + sm[i - 1]) * 1000;
  }

  const poses: Pose[] = samples.map((p, i) => ({
    x: p.x,
    y: p.y,
    cab: (p.th * 180) / Math.PI,
    trailer: (trailer[i] * 180) / Math.PI,
  }));
  return { poses, tMs };
}

const { poses: POSES, tMs: T_MS } = build();

/** total drive time, ms */
export const DRIVE_MS = T_MS[T_MS.length - 1];
/** off the map's left edge, heading east in its lane: the exact server frame */
export const POSE_START: Pose = { x: START.x, y: START.y, cab: 0, trailer: 0 };
export const POSE_PARKED: Pose = POSES[POSES.length - 1];

/** the pose at `ms` into the drive (clamped) */
export function poseAt(ms: number): Pose {
  if (ms <= 0) return POSE_START;
  if (ms >= DRIVE_MS) return POSE_PARKED;
  let lo = 0, hi = T_MS.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (T_MS[mid] <= ms) lo = mid; else hi = mid;
  }
  const a = POSES[lo], b = POSES[hi];
  const k = (ms - T_MS[lo]) / (T_MS[hi] - T_MS[lo]);
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    cab: a.cab + (b.cab - a.cab) * k,
    trailer: a.trailer + (b.trailer - a.trailer) * k,
  };
}

/** where the driver's phone is for a pose */
export function phoneOf(p: Pose): Pt {
  const r = (p.cab * Math.PI) / 180;
  return { x: p.x + Math.cos(r) * PHONE_AHEAD, y: p.y + Math.sin(r) * PHONE_AHEAD };
}

/** the real test: a horizontal ray to the right, counting edge crossings with P.x < x */
export function insidePolygon(pt: Pt, poly: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > pt.y !== b.y > pt.y) {
      const x = ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x;
      if (pt.x < x) inside = !inside;
    }
  }
  return inside;
}

/** the first moment the phone is inside `poly` and has reached `fixY` (one GPS fix) */
export function fixMs(poly: readonly Pt[], fixY: number): number {
  for (let i = 0; i < POSES.length; i++) {
    const ph = phoneOf(POSES[i]);
    if (insidePolygon(ph, poly) && ph.y <= fixY) return T_MS[i];
  }
  return DRIVE_MS;
}

/** the transform attribute for a body of the truck */
export function bodyTransform(p: Pose, which: "cab" | "trailer"): string {
  return `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${p[which].toFixed(2)})`;
}

/** for tests and measurements: every sample of the drive */
export function driveSamples(): { t: number; pose: Pose }[] {
  return POSES.map((pose, i) => ({ t: T_MS[i], pose }));
}
