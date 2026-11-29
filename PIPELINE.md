# Two Friends — Long-Video Pipeline (GitHub Actions)

Bobo (tall, orange) + Pip (short, round) explain the world in English, then
dance together. Long episodes are 20–30 min, built from 30-second segments
rendered in parallel on GitHub Actions (free for public repos) and stitched
into one video. Nothing here touches the 30s honey sample: `render-30s.yml`
and the `TwoFriends` composition stay exactly as they are.

## Episode queue

| ep | title | length | segments | status |
|----|-------|--------|----------|--------|
| ep1 | Why Does the Moon Change Shape? | 21m 26s (1285.7s) | 43 (42×30s + 1×25.7s) | script+voice+mix done; render not yet dispatched |
| ep2 | _pick the next evergreen topic_ (same spirit: why do we see lightning before we hear thunder? why is the sky blue? ...) | ~20 min | ~40 | not started |

Channel has NO name yet — do NOT create any YouTube channel. Do NOT post
anything anywhere. Free tools only. One repo for the whole channel.

## How an episode is made (per episode, in order)

1. **Script** — dialogue in `ep1/build_ep1.py` style: beats of Bobo/Pip lines
   (English only, numbers as WORDS, facts checked), 5 acts, one dance
   invitation as the last line of each act. One voice per character, always:
   Bobo = `avocado_v2:vd2_r8_rep5k_3494_v068_28k_g5k` (voice A), Pip =
   `avocado_v2:vd2_r82_rep5k_2308_v068_28k_g5k` (Ironic Bookcase), both at
   speed 110. No pitch-shifting, ever.
2. **Builder** — `python3 build_ep1.py` (in the local `ep1/` work folder):
   TTSes every line, measures durations with ffprobe, lays out the timeline
   (0.30s head, 0.30s gaps, 10.0s dance after each act, 0.50s tail) and writes
   `src/videos/twofriends/episodes/ep1.ts` (line timings + dances) and
   `episodes.json` (total_s, total_frames, segment count). The builder is the
   single source of truth — the render and the mix both read its output.
3. **Mix** — `python3 ep1/audio/mix_ep1.py`: dialogue stem + music-box bed
   (C pentatonic, quiet under speech) + 120 BPM beat inside dance windows
   only, loudnorm to −15 LUFS / −1.2 dBTP. Produces `ep1/audio/mix.wav`
   (exactly total_s long). Audio is NEVER committed to this repo.
4. **Commit + push** the code + data files (`src/...`, `episodes.json`,
   `.github/workflows/*`, this file). Voice/mp3/wav files stay local.
5. **Render** — Actions → `render-episode` → Run workflow → episode `ep1`,
   segments `all`. One matrix job per 30s segment (900 frames each; the last
   segment is shorter — the workflow clamps its end frame). ~1–1.5h per job,
   20 concurrent max, so 43 segments finish in ~2–3h wall-clock. Each job
   uploads artifact `<ep>-seg-N` (retention 2 days). `fail-fast: false`: one
   bad segment never kills the rest — re-dispatch with segments `"5,12"` to
   redo only the failed ones.
6. **Stitch** — Actions → `stitch-episode` → Run workflow → episode `ep1`.
   Downloads all segment artifacts, concatenates in order (stream copy, no
   re-encode), FAILS if the duration is not the episode's total_s, uploads
   artifact `<ep>-video-only.mp4` (retention 2 days).
7. **Download + mux locally** — download the stitched video-only mp4, then:
   `ffmpeg -i <ep>-video-only.mp4 -i ep1/audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest <ep>-final.mp4`
   Then QA (blackdetect, frame checks at a few timestamps, FULL listen of the
   mix) before showing it to anyone.
8. **Clean up** — delete the segment + stitched artifacts from GitHub once
   the final mp4 is safely local (Actions → Artifacts → delete). This keeps
   artifact storage inside the free 500 MB allowance: a rendered episode is
   ~2.4 GB of segments + ~2.4 GB stitched while it sits there, so delete
   promptly; the overage while stored is only a few cents, but there is no
   reason to pay it.

## Segment layout (ep1)

- 43 segments, 900 frames (30s) each, except segment 42 (frames 37800–38571,
  25.716s). Frames are absolute in the 38572-frame episode composition.
- Shot plan is generated from the dialogue by `buildTimeline()` in
  `src/videos/twofriends/episode.ts`: wide two-shot at beat openings, speaker
  medium close-up per line, medium two-shot on punchlines (lines with
  `expr: "laugh"`), dance wide shot on the dance windows. Shots run 5–15s.
- Composition: `EpisodeFriends` (duration = 30-min cap, 54000 frames);
  episode picked by inputProps `--props '{"episode":"ep1"}'`. Render command
  per segment is in `render-episode.yml` (same flags as the sample:
  h264, CRF 16, scale 1.0, `GL_MODE=swangle`, `--timeout=600000`).

## Adding the next episode

1. Copy `ep1/build_ep1.py` → `ep2/build_ep2.py`, write the new script in it.
2. Run it: it writes `src/videos/twofriends/episodes/ep2.ts` + updates
   `episodes.json`. Run `ep2/audio/mix_ep2.py` (copy of `mix_ep1.py`) for
   the narration mix.
3. Register the episode in `src/videos/twofriends/episode.ts` (`EPISODES`
   map — add the import + one line).
4. Commit, push, dispatch `render-episode` with episode `ep2`, then
   `stitch-episode`, download, mux, QA, clean up. Same steps as ep1.

## Known limits (honest)

- Code animation, not motion capture: the dance is legs stepping in march
  mode + body bob + tilt + arm pumps + camera crane. It reads as a cheerful
  cartoon dance. No lip-sync (mouths do not move with the words; the speaker
  grins/talks via expression + head tilt).
- The shared world code carries a low-sun override for shot ids 11–12
  (`SUN_SHOT` in world.ts, a leftover from the Bridge short): two shots per
  episode get a slightly different sun angle. Harmless, not fixed on purpose.
- GitHub free tier: Actions minutes are free for public repos. Artifact
  storage over 500 MB is billed (~$0.25/GB/month, prorated) — hence the
  2-day retention + prompt deletion in step 8.
