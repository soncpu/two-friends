#!/usr/bin/env python3
"""Episode 1 mix: dialogue (2 voices) + light music-box bed + 120 BPM beat
for the dance windows. Same mix rules as the 30s honey sample (mix.py):
voice unchanged, music bed low under speech, beat only inside dance windows.
Master: -15 LUFS / -1.2 dBTP via ffmpeg loudnorm, exactly total_s long.
Writes: dialogue.wav, beat.wav, bed.wav, premaster.wav (float), mix.wav,
mix_report.json. Uses float32 stems (a 21-min float64 mix would need ~2 GB).
"""
import json, os, subprocess
import numpy as np
from scipy.io import wavfile

HERE = os.path.dirname(os.path.abspath(__file__))
EP1 = os.path.dirname(HERE)
VOICE_DIR = os.path.join(EP1, "voice")
SR = 48000
BPM = 120.0

with open(os.path.join(HERE, "mix_inputs.json")) as fh:
    INPUTS = json.load(fh)
LINES = [(l["file"], l["start"]) for l in INPUTS["lines"]]
DANCES = [(d[0], d[1]) for d in INPUTS["dances"]]
TOTAL = float(INPUTS["total_s"])
N = int(round(SR * TOTAL))


def decode_mp3(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def pluck(freq, dur, amp=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    env = np.exp(-t * 4.5)
    return amp * env * (np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(4 * np.pi * freq * t))


def in_dance(t):
    return any(a <= t < b for a, b in DANCES)


def main():
    # ---------- dialogue stem ----------
    dlg = np.zeros(N, dtype=np.float32)
    for fn, start in LINES:
        a = decode_mp3(os.path.join(VOICE_DIR, fn))
        s = int(round(start * SR))
        e = min(N, s + len(a))
        dlg[s:e] += a[:e - s]
    print(f"dialogue: {len(LINES)} lines placed")

    # ---------- beat stem (120 BPM, dance windows only) ----------
    beat = np.zeros(N, dtype=np.float32)
    spb = 60.0 / BPM  # 0.5 s per beat
    rng = np.random.default_rng(7)
    roots = [110.0, 87.31, 130.81, 98.0, 110.0]
    bar_no = 0
    for (d0, d1) in DANCES:
        # kick on every beat
        for k in range(int((d1 - d0) / spb) + 1):
            t0 = d0 + k * spb
            if t0 >= d1:
                break
            n = int(0.16 * SR)
            tt = np.arange(n) / SR
            f = 150 * np.exp(-tt * 28) + 45
            ph = np.cumsum(f) / SR
            env = np.exp(-tt * 22)
            s = int(round(t0 * SR))
            beat[s:s + n] += (0.9 * env * np.sin(2 * np.pi * ph)).astype(np.float32)
        # hat on every off-beat (8th notes)
        for k in range(int((d1 - d0) / (spb / 2)) + 1):
            t0 = d0 + k * spb / 2 + spb / 2
            if t0 >= d1:
                break
            n = int(0.05 * SR)
            noise = rng.standard_normal(n)
            hp = np.diff(noise, prepend=0.0)
            env = np.exp(-np.arange(n) / SR * 90)
            s = int(round(t0 * SR))
            beat[s:s + n] += (0.22 * env * hp).astype(np.float32)
        # bass: one root per bar (4 beats = 2 s), roots cycle across dances
        nbars = int((d1 - d0) / 2.0)
        for bar in range(nbars):
            root = roots[(bar_no + bar) % len(roots)]
            t0 = d0 + bar * 2.0
            for off in (0.0, 1.0):
                tt0 = t0 + off
                if tt0 >= d1:
                    continue
                n = int(0.45 * SR)
                tt = np.arange(n) / SR
                env = np.exp(-tt * 6)
                s = int(round(tt0 * SR))
                beat[s:s + n] += (0.4 * env * (np.sin(2 * np.pi * root * tt)
                                  + 0.25 * np.sin(4 * np.pi * root * tt))).astype(np.float32)
        bar_no += nbars

    # ---------- music-box bed (whole video, quiet under speech) ----------
    bed = np.zeros(N, dtype=np.float32)
    notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 783.99,
             659.25, 783.99, 880.0, 1046.5, 783.99, 659.25, 587.33, 523.25]
    for k in range(int(TOTAL / 0.5)):
        t0 = k * 0.5
        f = notes[k % len(notes)]
        amp = 0.03 if in_dance(t0) else 0.05
        note = pluck(f, 0.55, amp)
        s = int(round(t0 * SR))
        n = min(len(note), N - s)
        bed[s:s + n] += note[:n]

    # ---------- premaster + loudnorm ----------
    def write_wav(path, x, f32=False):
        x = np.clip(x, -1.0, 1.0)
        if f32:
            wavfile.write(path, SR, x.astype(np.float32))
        else:
            wavfile.write(path, SR, (x * 32767).astype(np.int16))

    write_wav(os.path.join(HERE, "dialogue.wav"), dlg)
    write_wav(os.path.join(HERE, "beat.wav"), beat)
    write_wav(os.path.join(HERE, "bed.wav"), bed)
    pre = dlg + bed + 0.9 * beat
    pre_path = os.path.join(HERE, "premaster.wav")
    write_wav(pre_path, pre, f32=True)
    mix_path = os.path.join(HERE, "mix.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", pre_path, "-af",
                    "loudnorm=I=-15:TP=-1.2:LRA=11:linear=true", "-ar", str(SR), "-ac", "2", mix_path],
                   check=True)
    r = subprocess.run(["ffmpeg", "-i", mix_path, "-af",
                        "loudnorm=I=-15:TP=-1.2:LRA=11:linear=true:print_format=json",
                        "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    stats = json.loads(r[r.index("{"):r.rindex("}") + 1])
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                "-of", "csv=p=0", mix_path], capture_output=True, text=True, check=True).stdout)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", mix_path, "-ac", "1", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    m = np.frombuffer(raw, dtype=np.float32)
    nsec = int(TOTAL)
    rms = [float(np.sqrt(np.mean(m[i * SR:(i + 1) * SR] ** 2))) for i in range(nsec)]
    quiet = [(i, round(v, 4)) for i, v in enumerate(rms) if v < 0.01]
    report = {"duration_s": round(dur, 3), "total_s": TOTAL, "loudnorm": stats,
              "rms_per_second_min": round(min(rms), 4),
              "quiet_seconds_below_0.01": quiet[:20],
              "lines": len(LINES), "dances": DANCES, "bpm": BPM}
    with open(os.path.join(HERE, "mix_report.json"), "w") as fh:
        json.dump(report, fh, indent=2)
    print(f"mix.wav: {dur:.3f}s (target {TOTAL:.3f}s)  integrated {stats['input_i']} LUFS -> "
          f"{stats['output_i']} LUFS, true peak {stats['output_tp']} dBTP")
    print(f"min RMS/s: {min(rms):.4f}; quiet seconds (<0.01): {len(quiet)} {quiet[:10]}")


if __name__ == "__main__":
    main()
