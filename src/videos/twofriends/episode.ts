// Episode timeline engine for the Two Friends long-video pipeline.
//
// An episode is DATA (lines with measured TTS timings + dance windows) in
// `episodes/<id>.ts`. buildTimeline() turns that data into a Timeline: total
// length, shot list, camera keys and DOF table, using the same framings as the
// 30s honey sample (story.ts: framingWide/Bobo/Pip/Medium/Dance). The
// EpisodeFriends composition activates the timeline with setActiveTimeline();
// the TwoFriends sample composition never does, so it keeps rendering exactly
// as before (see story.ts for the switch).
//
// Shot grammar (same as the sample, extended to long form):
//   wide    two-shot, slow push-in — episode/beat openings, re-establishes
//   bobo    Bobo medium close-up — his lines
//   pip     Pip medium close-up — his lines
//   medium  medium two-shot — punchlines (lines with expr "laugh")
//   dance   wide dance shot, crane up — the dance windows (120 BPM march)
// Cuts happen at line starts and dance boundaries; a shot runs at least ~5 s
// (no jumpy cuts on quick back-and-forth) and at most ~15 s.
import {
  FPS, D0, BOBO_AT, PIP_AT,
  framingWide, framingBobo, framingPip, framingMedium, framingDance,
} from "./story";
import type { ShotDef, Dof, Key, Timeline, EpisodeLine } from "./story";
import { EP1_ID, EP1_TITLE, EP1_TOTAL_S, EP1_LINES, EP1_DANCES } from "./episodes/ep1";

export type { EpisodeLine, Timeline } from "./story";

export type EpisodeDef = {
  id: string;
  title: string;
  totalS: number;
  lines: EpisodeLine[];
  dances: [number, number][];
};

export const EPISODES: Record<string, EpisodeDef> = {
  [EP1_ID]: { id: EP1_ID, title: EP1_TITLE, totalS: EP1_TOTAL_S, lines: EP1_LINES, dances: EP1_DANCES },
};

/** longest an episode composition may be: 30 min (the per-video cap) */
export const EPISODE_MAX_FRAMES = 30 * 60 * FPS;

type ShotKind = "wide" | "bobo" | "pip" | "medium" | "dance";
const MIN_SHOT_F = 150; // 5 s — never cut faster than this (except dance boundaries)
const MAX_SHOT_F = 450; // 15 s — force a cut past this

export function buildTimeline(def: EpisodeDef): Timeline {
  const totalFrames = Math.ceil(def.totalS * FPS);
  const lines = [...def.lines].sort((a, b) => a.start - b.start);
  const dances = [...def.dances].sort((a, b) => a[0] - b[0]);

  // ---- plan shots: walk the timeline, cutting at line starts / dance edges ----
  type Planned = { kind: ShotKind; a: number; b: number };
  const shots: Planned[] = [];
  let cur: { kind: ShotKind; a: number } = { kind: "wide", a: 0 };
  const close = (b: number) => { if (b > cur.a) shots.push({ kind: cur.kind, a: cur.a, b }); };
  const cutTo = (f: number, kind: ShotKind) => {
    if (f <= cur.a) return;
    if (kind === cur.kind) return; // same kind: no visible cut, keep rolling
    close(f);
    cur = { kind, a: f };
  };

  // merge lines + dance edges into one event stream
  type Ev = { f: number; what: "line"; line: EpisodeLine } | { f: number; what: "danceStart"; d: [number, number] } | { f: number; what: "danceEnd"; d: [number, number] };
  const evs: Ev[] = [];
  for (const l of lines) evs.push({ f: Math.round(l.start * FPS), what: "line", line: l });
  for (const d of dances) {
    evs.push({ f: Math.round(d[0] * FPS), what: "danceStart", d });
    evs.push({ f: Math.round(d[1] * FPS), what: "danceEnd", d });
  }
  evs.sort((a, b) => a.f - b.f);

  let prevBeat = -1;
  for (const ev of evs) {
    if (ev.what === "danceStart") {
      cutTo(ev.f, "dance");
    } else if (ev.what === "danceEnd") {
      cutTo(ev.f, "wide"); // re-establish after the dance
    } else {
      const l = ev.line;
      const f = ev.f;
      const held = f - cur.a;
      const lineDurF = Math.round((l.end - l.start) * FPS);
      const want: ShotKind = l.who === "bobo" ? "bobo" : "pip";
      if (l.beat !== prevBeat) {
        // new beat: re-establish on the wide (unless we just came out of a dance)
        if (cur.kind !== "dance") cutTo(f, "wide");
        prevBeat = l.beat;
      } else if (l.expr === "laugh") {
        cutTo(f, "medium"); // punchline reaction shot
      } else if (cur.kind === want) {
        // already on the speaker: only cut away if the shot is stale
        if (held >= MAX_SHOT_F) cutTo(f, "medium");
      } else {
        // camera is on someone else (or a wide/medium): cut to the speaker
        // when the line is long enough to be worth it (>= 2 s) or the shot
        // is old enough (>= 5 s). Short interjections keep the current shot
        // (a brief listener reaction) instead of a jumpy sub-2s cut.
        if (lineDurF >= 60 || held >= MIN_SHOT_F) cutTo(f, want);
      }
    }
  }
  close(totalFrames);

  // ---- build ShotDefs, camera keys, DOF from the plan ----
  const shotDefs: ShotDef[] = shots.map((s, i) => ({
    id: i + 1, a: s.a, b: s.b, light: "day", crowd: "none", tau: (t: number) => t,
  }));
  const cams: Record<number, Key[]> = {};
  const dof: Dof[] = [];
  shots.forEach((s, i) => {
    const id = i + 1;
    const framing =
      s.kind === "wide" ? (f: number) => framingWide(f, s.a)
      : s.kind === "bobo" ? (f: number) => framingBobo(f, s.a)
      : s.kind === "pip" ? (f: number) => framingPip(f, s.a)
      : s.kind === "medium" ? (f: number) => framingMedium(f, s.a)
      : (f: number) => framingDance(f, s.a, s.b - s.a);
    cams[id] = [{ f: s.a, s: framing }];
    dof.push({
      f: s.a,
      cInf: s.kind === "bobo" || s.kind === "pip" ? 12 : s.kind === "medium" ? 8 : 0,
      focus: s.kind === "bobo" ? () => [BOBO_AT[0], D0 + 1.6, BOBO_AT[2]]
        : s.kind === "pip" ? () => [PIP_AT[0], D0 + 1.6, PIP_AT[2]]
        : undefined,
    });
  });

  return { totalFrames, shots: shotDefs, cams, dof, lines: def.lines, dances: def.dances, plan: shots };
}
