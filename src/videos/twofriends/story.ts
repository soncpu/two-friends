// Timeline of the Two Friends short: two original characters (Bobo + Pip) meet in the park,
// chat about a true fact (honey never goes bad), then dance together to a 120 BPM beat.
// Same world/camera grammar as the Bridge short (story.ts), but a static park scene: no bridge
// collapse, no crowd, no crossfades, no flash. TOTAL = 900 frames = 30.000 s @ 30 fps.
//
// Dialogue timeline (measured TTS durations, speed 110, gaps 0.30 s, head 0.30 s):
//   bobo_01  0.300-2.244  "Hey Pip, guess what I learned?"
//   pip_01   2.544-5.400  "What? You learned to dance?"
//   bobo_02  5.700-11.484 "Honey never goes bad. They found some in Egyptian tombs, three thousand years old, still good!"
//   pip_02   11.784-15.504 "Three thousand years? My snacks don't last three days!"
//   bobo_03  15.804-19.572 "Then blame the honey. Let's dance like it's three thousand years ago!"
//   DANCE    20.0-29.5 (120 BPM), tail 29.5-30.0
export const FPS = 30;
export const TOTAL = 900;
export const D0 = 6.0; // bank top + deck height (m)
export const HALF = 27; // towers at z = +-27, span 54 m
export const FILES = [-1.65, -0.55, 0.55, 1.65];
export const ROW_GAP = 1.3;
export const COUNT = 74;
export const PARK: V3 = [70, D0, -75]; // swing pivot base (x, ground y, z)
export type V3 = [number, number, number];

/** where the two friends stand (north of the swing frame, on the sand circle) */
export const BOBO_AT: V3 = [69.35, D0, -72.0];
export const PIP_AT: V3 = [70.65, D0, -72.0];
/** dance starts here (seconds); 120 BPM = 2 steps/s */
export const DANCE_START = 20.0;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- story physics (kept for compatibility with the copied cast/world code) ----------------
// The bridge never moves in this short: bounce/drop/snap are all zero. The functions below keep the
// original signatures so the unchanged world.ts / cast.ts dead code still type-checks.
export const front = (tau: number) => 26 - 1.6 * (tau - 4.4);
export const marchPhase = (tau: number) => ((tau % 1) + 1) % 1;
export const SNAP = 34.62, DROP0 = 36.35, DROP1 = 36.95;
export const amp = (tau: number) =>
  lin([[14.85, 0], [17.8, 0.07], [21.4, 0.13], [27.4, 0.26], [33.0, 0.46], [SNAP, 0.55], [SNAP + 0.35, 0.0]], tau);
export const stomp = (tau: number) => lin([[21.4, 1.0], [27.4, 1.35], [33, 1.5]], tau);
export const shapeZ = (z: number) => (Math.abs(z) < HALF ? Math.cos((Math.PI * z) / (2 * HALF)) : 0);
export const dropW = (z: number) => smooth((20 - z) / 26);
export const dropU = (tau: number) => (tau < DROP0 ? 0 : Math.min(1, ((tau - DROP0) / (DROP1 - DROP0)) ** 2));
export const DROP_H = 6.6;

export type BridgeState = { bounce: number; drop: number; snap: number; collapsed: boolean };
export const deckY = (z: number, b: BridgeState) => D0 + b.bounce * shapeZ(z) - b.drop * DROP_H * dropW(z);

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "march" | "fall" | "water" | "bank" | "tourists" | "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 171, light: "day", crowd: "none", tau: (t) => t }, // wide two-shot: bobo_01 + pip_01
  { id: 2, a: 171, b: 354, light: "day", crowd: "none", tau: (t) => t }, // Bobo MS: the honey fact
  { id: 3, a: 354, b: 474, light: "day", crowd: "none", tau: (t) => t }, // Pip MS: the punchline
  { id: 4, a: 474, b: 600, light: "day", crowd: "none", tau: (t) => t }, // medium two-shot: "let's dance"
  { id: 5, a: 600, b: TOTAL, light: "day", crowd: "none", tau: (t) => t }, // wide dance, 20.0-30.0 s
];
/** hard cuts only (no crossfades); no flash */
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 99999;

export const shotAt = (f: number) => { const S = activeShots(); return S.find((s) => f >= s.a && f < s.b) ?? S[S.length - 1]; };
/** layers to draw at frame f: base shot, plus the next shot fading in during a crossfade */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of activeShots()) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** the bridge is intact for the whole short */
export const bridgeState = (id: number, t: number): BridgeState => ({ bounce: 0, drop: 0, snap: 0, collapsed: false });

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type Shot = Partial<Cam> & { pos: V3; look: V3 };
export type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
/** reference camera ease: symmetric smootherstep (attack = release, ~10 f each on a 23 f move) */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
/** push-in factor since f0: the subject grows ~rate per frame */
export const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** dolly push: camera slides toward the look point by factor k */
export const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** zoom push (camera stays put): tan(fov/2) shrinks by k */
export const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });

// near-left anchorage where the bolt lives, and the free end of the snapped backstay (kept for compatibility)
export const ANCHOR: V3 = [-2.7, D0 + 0.62, -37];
export const snapEnd = (snap: number): V3 => {
  const u = easeOut(snap);
  return [ANCHOR[0] - 0.6 * u, ANCHOR[1] + 5.5 * u - 2.0 * u * u, ANCHOR[2] + 4.5 * u];
};

// ---- framings (f -> camera); friends at z = -72.0, cameras south of them looking north ----
// Generalized by shot-start frame f0 so episode timelines can reuse them; S1a..S5a
// below are the 30s sample's framings (f0 = the sample's shot starts), unchanged.
/** wide two-shot, slow push-in */
export const framingWide = (f: number, f0: number) => dolly([70, D0 + 2.1, -79.2], [70, D0 + 1.35, -72.0], pushK(f, f0, 0.002), { fov: 42 });
/** Bobo medium close-up */
export const framingBobo = (f: number, f0: number) => dolly([68.5, D0 + 1.7, -75.4], [69.35, D0 + 1.5, -72.0], pushK(f, f0, 0.002), { fov: 36 });
/** Pip medium close-up */
export const framingPip = (f: number, f0: number) => dolly([71.5, D0 + 1.7, -75.4], [70.65, D0 + 1.5, -72.0], pushK(f, f0, 0.002), { fov: 36 });
/** medium two-shot */
export const framingMedium = (f: number, f0: number) => dolly([70, D0 + 2.0, -77.2], [70, D0 + 1.4, -72.0], pushK(f, f0, 0.002), { fov: 40 });
/** wide dance shot, slow crane up + push as they dance (durF = dance length in frames) */
export const framingDance = (f: number, f0: number, durF = 300) => { const u = glide((f - f0) / durF); return dolly([70, D0 + 2.5 + 0.5 * u, -79.9], [70, D0 + 1.3, -72.0], pushK(f, f0, 0.0015), { fov: 44 }); };
// shot 1: wide two-shot, slow push-in on "Hey Pip, guess what I learned?"
const S1a = (f: number) => framingWide(f, 0);
// shot 2: Bobo medium close-up for the honey fact
const S2a = (f: number) => framingBobo(f, 171);
// shot 3: Pip medium close-up for the punchline
const S3a = (f: number) => framingPip(f, 354);
// shot 4: medium two-shot for "Then blame the honey. Let's dance..."
const S4a = (f: number) => framingMedium(f, 474);
// shot 5: wide dance shot, slow crane up + push as they dance
const S5a = (f: number) => framingDance(f, 600);

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }],
  2: [{ f: 171, s: S2a }],
  3: [{ f: 354, s: S3a }],
  4: [{ f: 474, s: S4a }],
  5: [{ f: 600, s: S5a }],
};

/** no impact kicks in this short */
export const kickAt = (t: number) => 0;
export const camAt = (id: number, f: number): Cam => run(activeCams()[id], f);
/** frame at which the current key's move has finished (for picking billboard views per key, not per frame) */
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of activeCams()[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field ----------------
/** cInf = blur-disc radius in px at 1080x1920 for things at infinity; 0 = all sharp.
 *  Close-ups get mild DOF on the speaker's eyes; wides stay sharp so the dance reads. */
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 }, // wide two-shot: sharp
  { f: 171, cInf: 12, focus: () => [BOBO_AT[0], D0 + 1.6, BOBO_AT[2]] }, // Bobo MS, his eyes sharp
  { f: 354, cInf: 12, focus: () => [PIP_AT[0], D0 + 1.6, PIP_AT[2]] }, // Pip MS, his eyes sharp
  { f: 474, cInf: 8 }, // medium two-shot: focus = look (both friends)
  { f: 600, cInf: 0 }, // dance wide: sharp
];
export const dofAt = (f: number) => {
  const T = activeDof();
  let i = 0; while (i + 1 < T.length && f >= T[i + 1].f) i++;
  const d = T[i], p = T[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
/** what the lens focuses on (DOF): the DOF table's focus point, else the camera look point */
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

/** near framing objects: none in this short (Kenney GLBs are not in the repo) */
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];

// ---------------- episode timelines (long-video pipeline) ----------------
// A Timeline is everything that varies per episode: total length, shot list,
// camera keys, DOF table, dialogue schedule and dance windows. The 30s honey
// sample is the DEFAULT: when no timeline is active (the TwoFriends
// composition never calls setActiveTimeline), every accessor below returns the
// sample's own constants, so the sample renders exactly as before. The
// EpisodeFriends composition calls setActiveTimeline(buildTimeline(ep)) once
// per render; each `remotion render` invocation is a fresh process rendering
// exactly one composition, so the module-level switch is safe.
export type EpisodeLine = { start: number; end: number; who: "bobo" | "pip"; beat: number; text: string; expr?: "grin" | "laugh" };
export type Timeline = {
  totalFrames: number;
  shots: ShotDef[];
  cams: Record<number, Key[]>;
  dof: Dof[];
  lines: EpisodeLine[];
  dances: [number, number][];
  /** shot plan (kind per shot) — debug/verification aid, same order as shots */
  plan?: { kind: string; a: number; b: number }[];
};
let activeTimeline: Timeline | null = null;
export const setActiveTimeline = (t: Timeline | null) => { activeTimeline = t; };
export const getActiveTimeline = (): Timeline | null => activeTimeline;
/** shots of the active timeline, else the sample's SHOTS */
export const activeShots = (): ShotDef[] => activeTimeline?.shots ?? SHOTS;
/** camera keys of the active timeline, else the sample's CAMS */
export const activeCams = (): Record<number, Key[]> => activeTimeline?.cams ?? CAMS;
/** DOF table of the active timeline, else the sample's DOF */
export const activeDof = (): Dof[] => activeTimeline?.dof ?? DOF;
