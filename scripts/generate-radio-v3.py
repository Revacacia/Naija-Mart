#!/usr/bin/env python3
"""City radio v3: MORE jingles + fictional product ads.

Shem: radio felt like only the Area FM ID jingle loop, so this adds
station jingle variants (morning / drive / Highlife Gold / Street Wave /
news sting / request line) and adverts for products that do not exist
(invented brands only, plain standard English throughout so every
word is easy to understand, no real trademarks, no Naija Mart
mention). Self-contained: same approach as
generate-radio-v2.py -- Nigerian TTS voices via /opt/hatch/bin/tts,
beds/stings composed in numpy, ffmpeg loudnorm master at 96k.

Each item: TTS voice first, measure it, then compose a backing sting
sized to the voice (voice + tail, clamped to the target window) and
mix the voice over it, so jingles land ~6-10s and ads ~10-14s.
"""
import subprocess, math, os, wave
import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "public", "audio", "radio")
TMP = "/tmp/city-radio-v3"
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
SR = 44100
np.random.seed(23)

F_PRES = "avocado_v2:vg_ng_f23"; M_PRES = "avocado_v2:vg_ng_m27"
F_NEWS = "avocado_v2:vg_ng_f04"; M_TRAF = "avocado_v2:vg_ng_m30"
F_WARM = "avocado_v2:vg_ng_f51"; M_RICH = "avocado_v2:vg_ng_m23"
F_AD   = "avocado_v2:vg_ng_f06"; M_AD   = "avocado_v2:vg_ng_m33"

# ---------- backing composition (original, no samples; as v2) ----------
def env(n, a=0.005, d=0.12):
    e = np.ones(n); ai = min(n, int(a * SR)); di = min(n, int(d * SR))
    if ai: e[:ai] = np.linspace(0, 1, ai)
    if di: e[-di:] *= np.linspace(1, 0, di) ** 1.5
    return e
def tone(f, dur, kind="sine", vol=0.3):
    n = int(dur * SR); t = np.arange(n) / SR; ph = 2 * np.pi * f * t
    w = {"sine": np.sin(ph), "tri": 2 / np.pi * np.arcsin(np.sin(ph)),
         "saw": 2 * (ph / (2 * np.pi) % 1) - 1}.get(kind, np.sin(ph))
    return w * env(n, 0.004, min(0.25, dur * 0.7)) * vol
def pluck(f, dur=0.5, vol=0.2):
    n = int(dur * SR); t = np.arange(n) / SR
    return (np.sin(2*np.pi*f*t) + 0.55*np.sin(4*np.pi*f*t) + 0.22*np.sin(6*np.pi*f*t)) * np.exp(-t * 7) * vol
def rhodes(f, dur=1.2, vol=0.15):
    n = int(dur * SR); t = np.arange(n) / SR
    return (np.sin(2*np.pi*f*t) + 0.35*np.sin(4*np.pi*f*t)*np.exp(-t*4)) * np.exp(-t*1.6) * env(n, 0.006, 0.2) * vol
def kick(vol=0.9):
    n = int(0.28 * SR); t = np.arange(n) / SR; f = 130 * np.exp(-t * 22) + 42
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 13) * vol
def logdrum(f=98, vol=0.55):
    n = int(0.5 * SR); t = np.arange(n) / SR; fr = f * (1.6 * np.exp(-t * 18) + 1)
    return (np.sin(2*np.pi*np.cumsum(fr)/SR) + 0.3*np.sin(4*np.pi*f*t)*np.exp(-t*9)) * np.exp(-t * 6.5) * vol
def snare(vol=0.4):
    n = int(0.18 * SR); t = np.arange(n) / SR
    nz = np.diff(np.concatenate([[0], np.random.randn(n)]))
    return (nz * 0.7 + np.sin(2 * np.pi * 190 * t) * 0.5) * np.exp(-t * 26) * vol
def hat(vol=0.16, open_=False):
    dur = 0.22 if open_ else 0.05; n = int(dur * SR); t = np.arange(n) / SR
    nz = np.diff(np.concatenate([[0], np.random.randn(n)]))
    nz = np.diff(np.concatenate([[0], nz]))
    return nz * np.exp(-t * (14 if open_ else 70)) * vol
def shaker(vol=0.12):
    n = int(0.09 * SR); t = np.arange(n) / SR
    nz = np.diff(np.concatenate([[0], np.random.randn(n)]))
    return nz * np.sin(np.pi * np.minimum(1, t / 0.09)) ** 2 * vol
def conga(f=220, vol=0.25):
    n = int(0.22 * SR); t = np.arange(n) / SR
    return (np.sin(2*np.pi*f*t) + 0.4*np.sin(2*np.pi*f*1.5*t)) * np.exp(-t * 20) * vol
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)

class Track:
    def __init__(self, dur): self.buf = np.zeros((int(dur * SR), 2))
    def add(self, sig, at, pan=0.0):
        i = int(at * SR); j = min(len(self.buf), i + len(sig))
        if j <= i: return
        l = math.sqrt((1 - pan) / 2) * 1.414; r = math.sqrt((1 + pan) / 2) * 1.414
        self.buf[i:j, 0] += sig[:j-i] * l; self.buf[i:j, 1] += sig[:j-i] * r
    def write_wav(self, path):
        d = int(0.28 * SR); echo = np.zeros_like(self.buf); echo[d:] = self.buf[:-d] * 0.14
        x = np.tanh((self.buf + echo) * 1.12) * 0.8
        fi, fo = int(0.05 * SR), int(1.2 * SR)
        x[:fi] *= np.linspace(0, 1, fi)[:, None]; x[-fo:] *= np.linspace(1, 0, fo)[:, None]
        with wave.open(path, "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())

def sting_track(dur, bpm, root, style, motif, energy=1.0):
    """Short produced backing: drums + bass + chords + a plucked motif
    sting at the head and tail (the bit you hum), voice sits in between."""
    beat = 60 / bpm; tr = Track(dur)
    chords = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]]
    roots = [0, -3, -7, -5]
    bars = int(math.ceil(dur / (4 * beat)))
    for bar in range(bars):
        t0 = bar * 4 * beat
        if t0 >= dur: break
        ch = [root + c for c in chords[bar % 4]]
        bass = root + roots[bar % 4] - 12
        for b in range(4):
            tb = t0 + b * beat
            if tb >= dur: break
            if style == "high":
                if b in (0, 2): tr.add(kick(0.55 * energy), tb)
                if b in (1, 3): tr.add(snare(0.2 * energy), tb)
            elif style == "news":
                if b == 0: tr.add(kick(0.45 * energy), tb)
            else:
                tr.add(kick(0.8 * energy), tb)
                if style == "afro" and b in (1, 3): tr.add(snare(0.3 * energy), tb)
            for s8 in range(2):
                tr.add(hat((0.1 if s8 else 0.14) * energy), tb + s8 * 0.5 * beat, pan=0.25)
                tr.add(shaker(0.09 * energy), tb + (s8 * 0.5 + 0.25) * beat, pan=-0.3)
        if style != "news":
            tr.add(conga(196, 0.16 * energy), t0 + 1.5 * beat, pan=-0.4)
            tr.add(conga(262, 0.14 * energy), t0 + 3.5 * beat, pan=0.4)
        if style == "piano":
            for step, off in [(0, 0), (1.5, 0), (2.5, 3), (3.5, 10)]:
                tr.add(logdrum(NOTE(bass + 12 + off), 0.48 * energy), t0 + step * beat)
        elif style == "high":
            for step, off in [(0, 0), (1, 7), (2, 12), (3, 7)]:
                tr.add(tone(NOTE(bass + 12 + off), 0.4, "tri", 0.28 * energy), t0 + step * beat)
            arp = [ch[0]+12, ch[1]+12, ch[2]+12, ch[1]+19, ch[2]+12, ch[1]+12, ch[0]+19, ch[1]+12]
            for i, m in enumerate(arp):
                tr.add(pluck(NOTE(m), 0.55, 0.12), t0 + i * 0.5 * beat, pan=-0.25 if i % 2 else 0.25)
        elif style == "news":
            tr.add(tone(NOTE(bass), beat * 3.5, "tri", 0.18), t0)
        else:  # afro
            for step, off in [(0, 0), (0.75, 0), (1.5, 12), (2.0, 0), (2.75, 7), (3.5, 10)]:
                tr.add(tone(NOTE(bass + 12 + off), 0.32, "tri", 0.32 * energy), t0 + step * beat)
            for i in range(4):
                tr.add(pluck(NOTE(ch[i % 3] + 12), 0.22, 0.06), t0 + (i + 0.5) * beat, pan=0.3)
        for i, m in enumerate(ch):
            tr.add(rhodes(NOTE(m + 12), beat * 3.7, 0.09), t0 + i * 0.02, pan=-0.2 + i * 0.2)
    # motif sting: head (before voice) + tail answer (after voice)
    for i, m in enumerate(motif):
        tr.add(pluck(NOTE(m), 0.7, 0.22), i * beat * 0.5, pan=0.15)
        tr.add(rhodes(NOTE(m - 12), 0.9, 0.1), i * beat * 0.5, pan=-0.15)
    tail_at = max(0.0, dur - len(motif) * beat * 0.5 - 0.55)
    for i, m in enumerate(motif):
        tr.add(pluck(NOTE(m), 0.7, 0.2), tail_at + i * beat * 0.5, pan=-0.15)
        tr.add(rhodes(NOTE(m - 12), 0.9, 0.09), tail_at + i * beat * 0.5, pan=0.15)
    return tr

# ---------- voices / mastering (as v2) ----------
def tts(text, voice, out):
    # Slower than default (92 vs 100) so every word lands clearly.
    subprocess.run(["/opt/hatch/bin/tts", "speak", "--voice", voice, "--language", "en",
                    "--speed", "92",
                    "--output", out, "--text-stdin"],
                   input=text.encode(), check=True, capture_output=True)
def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "csv=p=0", path], capture_output=True, text=True, check=True)
    return float(r.stdout.strip())
def master(inp, out, bitrate="96k"):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", inp, "-af",
                    "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100",
                    "-codec:a", "libmp3lame", "-b:a", bitrate, out], check=True)

def make_item(name, voice, text, style, bpm, root, motif,
              min_dur, max_dur, bed_vol, jingle_fx=False):
    raw = os.path.join(TMP, name + "-voice.mp3")
    tts(text, voice, raw)
    vdur = duration(raw)
    total = min(max(vdur + 1.9, min_dur), max_dur)
    if vdur + 1.2 > total:  # never truncate the voice
        total = vdur + 1.2
    back_wav = os.path.join(TMP, name + "-back.wav")
    sting_track(total, bpm, root, style, motif,
                energy=0.55 if style == "news" else 1.0).write_wav(back_wav)
    fx = ",aecho=0.8:0.5:70:0.07" if jingle_fx else ""
    mix = os.path.join(TMP, name + "-mix.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", back_wav, "-i", raw,
                    "-filter_complex",
                    f"[0:a]volume={bed_vol}[bed];"
                    f"[1:a]adelay=700|700,acompressor=threshold=-18dB:ratio=3:attack=5:release=120{fx},volume=1.3[v];"
                    f"[bed][v]amix=inputs=2:duration=first:dropout_transition=0,alimiter=limit=0.94[a]",
                    "-map", "[a]", mix], check=True)
    out = os.path.join(OUT, name + ".mp3")
    master(mix, out, "96k")
    print(f"{name}.mp3 voice={vdur:.1f}s total={duration(out):.2f}s", flush=True)

# name, voice, text, style, bpm, root, motif
JINGLES = [
 ("jingle-area-morning", F_PRES,
  "Area FM Morning! Wake up and start your day with music, on one zero one point five.",
  "afro", 116, 53, [65, 69, 72, 76]),
 ("jingle-area-drive", M_PRES,
  "Area FM Drive Time! We will take you home with music and traffic news, "
  "on one zero one point five, your city station.",
  "afro", 108, 50, [62, 66, 69, 74]),
 ("jingle-highlife-gold", M_RICH,
  "Highlife Gold, ninety eight point one. Golden guitars and golden memories, all day long.",
  "high", 98, 55, [67, 71, 74, 79]),
 ("jingle-street-wave", M_TRAF,
  "Street Wave, one zero five point three! Turn up the volume, and let the whole street hear the music!",
  "piano", 112, 57, [69, 72, 76, 81]),
 ("jingle-city-news", F_NEWS,
  "Area FM City News. Hear what is happening in the city, first, right here.",
  "news", 100, 50, [62, 69, 74]),
 ("jingle-request-line", F_WARM,
  "This is the Area FM Request Line! Call or send a text, and tell us your song. "
  "We are waiting to hear from you!",
  "afro", 112, 55, [67, 72, 76, 79]),
]

# Fictional brands only -- these products do not exist.
ADVERTS = [
 ("advert-zobo-spark", F_AD,
  "Is the sun hot today? Cool down with Zobo Spark. "
  "It is a cold hibiscus and ginger drink, with a sweet, sharp taste. "
  "Zobo Spark. Refresh your day.",
  "afro", 116, 53, [65, 69, 72, 69]),
 ("advert-kuli-crunch", M_AD,
  "Kuli Crunch snack bars! Made with groundnuts, with a loud crunch and energy for the road. "
  "Take Kuli Crunch with you, wherever you go.",
  "piano", 110, 50, [62, 65, 69, 65]),
 ("advert-yaji-fire", F_AD,
  "Yaji Fire suya spice cubes! Crush a cube, sprinkle it on your meat, "
  "and enjoy the rich taste of suya. Yaji Fire. Taste the fire!",
  "afro", 112, 51, [63, 67, 70, 75]),
 ("advert-golden-puffs", F_WARM,
  "Golden Puffs plantain snacks! Sweet plantain with a light crunch, and not too much oil. "
  "Perfect for the office, the journey, or film night. Golden Puffs. A happy snack, any time.",
  "high", 104, 55, [67, 71, 74, 71]),
 ("advert-tigernut-gold", M_AD,
  "Tigernut Gold! A creamy tiger nut drink, naturally sweet and served ice cold. "
  "Fresh, smooth, and full of energy. Tigernut Gold. Drink gold. Feel bold!",
  "high", 100, 53, [65, 69, 72, 77]),
 ("advert-bubbla", F_AD,
  "Bubbla washing powder! One small scoop makes plenty of foam, "
  "and your white clothes shine like new. Tough stains do not stand a chance. "
  "Bubbla. Wash it. Shine it!",
  "piano", 114, 57, [69, 73, 76, 73]),
]

def main():
    for name, voice, text, style, bpm, root, motif in JINGLES:
        make_item(name, voice, text, style, bpm, root, motif,
                  min_dur=6.0, max_dur=10.0, bed_vol=0.28, jingle_fx=True)
    for name, voice, text, style, bpm, root, motif in ADVERTS:
        make_item(name, voice, text, style, bpm, root, motif,
                  min_dur=10.0, max_dur=14.0, bed_vol=0.20)
    print("done")

if __name__ == "__main__":
    main()
