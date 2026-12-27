#!/usr/bin/env python3
"""Generate Naija Mart radio station audio (original, fictional stations).

Presenter/news/weather/market/traffic/advert/podcast voices are synthesized
with Nigerian TTS voices; songs/jingles/beds are composed here with numpy
(Afrobeats / highlife / amapiano-flavoured originals, no samples, no real
artists). Output: public/audio/radio/*.mp3, streamed one segment at a time
by the game so low-end phones never decode the whole station at once.
"""
import subprocess, sys, math, os
import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "public", "audio", "radio")
TMP = "/tmp/naija-radio"
os.makedirs(OUT, exist_ok=True)
os.makedirs(TMP, exist_ok=True)
SR = 44100

# ---------------- music composition ----------------
def env(n, a=0.005, d=0.12):
    e = np.ones(n)
    ai = min(n, int(a * SR)); di = min(n, int(d * SR))
    if ai: e[:ai] = np.linspace(0, 1, ai)
    if di: e[-di:] *= np.linspace(1, 0, di) ** 1.5
    return e

def tone(freq, dur, kind="sine", vol=0.3, slide=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = freq * (1 + slide * t / max(dur, 0.01))
    ph = 2 * np.pi * np.cumsum(f) / SR
    if kind == "sine": w = np.sin(ph)
    elif kind == "tri": w = 2 / np.pi * np.arcsin(np.sin(ph))
    elif kind == "saw": w = 2 * (ph / (2 * np.pi) % 1) - 1
    elif kind == "square": w = np.sign(np.sin(ph)) * 0.6
    else: w = np.sin(ph)
    return w * env(n, 0.004, min(0.25, dur * 0.7)) * vol

def pluck(freq, dur=0.5, vol=0.22):
    n = int(dur * SR); t = np.arange(n) / SR
    w = (np.sin(2*np.pi*freq*t) + 0.55*np.sin(4*np.pi*freq*t) + 0.22*np.sin(6*np.pi*freq*t))
    return w * np.exp(-t * 7) * vol

def rhodes(freq, dur=1.2, vol=0.16):
    n = int(dur * SR); t = np.arange(n) / SR
    w = np.sin(2*np.pi*freq*t) + 0.35*np.sin(4*np.pi*freq*t)*np.exp(-t*4) + 0.12*np.sin(2*np.pi*freq*3.01*t)*np.exp(-t*6)
    return w * np.exp(-t * 1.6) * env(n, 0.006, 0.2) * vol

def kick(vol=0.9):
    n = int(0.28 * SR); t = np.arange(n) / SR
    f = 130 * np.exp(-t * 22) + 42
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t*13) * vol

def logdrum(freq=98, vol=0.55):
    n = int(0.5 * SR); t = np.arange(n) / SR
    f = freq * (1.6*np.exp(-t*18) + 1)
    w = np.sin(2*np.pi*np.cumsum(f)/SR) + 0.3*np.sin(4*np.pi*freq*t)*np.exp(-t*9)
    return w * np.exp(-t*6.5) * vol

def snare(vol=0.4):
    n = int(0.18 * SR); t = np.arange(n) / SR
    noise = np.random.randn(n)
    noise = np.diff(np.concatenate([[0], noise]))  # brighten
    return (noise*0.7 + np.sin(2*np.pi*190*t)*0.5) * np.exp(-t*26) * vol

def hat(vol=0.16, open_=False):
    dur = 0.22 if open_ else 0.05
    n = int(dur * SR); t = np.arange(n) / SR
    noise = np.random.randn(n)
    noise = np.diff(np.concatenate([[0], noise]))
    noise = np.diff(np.concatenate([[0], noise]))
    return noise * np.exp(-t*(14 if open_ else 70)) * vol

def shaker(vol=0.12):
    n = int(0.09 * SR); t = np.arange(n) / SR
    noise = np.random.randn(n)
    noise = np.diff(np.concatenate([[0], noise]))
    return noise * np.sin(np.pi*np.minimum(1, t/0.09))**2 * vol

def conga(freq=220, vol=0.25):
    n = int(0.22 * SR); t = np.arange(n) / SR
    return (np.sin(2*np.pi*freq*t) + 0.4*np.sin(2*np.pi*freq*1.5*t)) * np.exp(-t*20) * vol

class Track:
    def __init__(self, dur):
        self.buf = np.zeros((int(dur*SR), 2))
    def add(self, sig, at, pan=0.0):
        i = int(at*SR); j = min(len(self.buf), i+len(sig))
        if j <= i: return
        l = math.sqrt((1-pan)/2)*1.414; r = math.sqrt((1+pan)/2)*1.414
        self.buf[i:j, 0] += sig[:j-i]*l
        self.buf[i:j, 1] += sig[:j-i]*r
    def finish(self, path, bitrate="96k"):
        # gentle stereo echo + soft limit + fade in/out
        d = int(0.28*SR)
        echo = np.zeros_like(self.buf); echo[d:] = self.buf[:-d]*0.16
        x = self.buf + echo
        x = np.tanh(x*1.15)*0.82
        fi, fo = int(0.4*SR), int(1.2*SR)
        x[:fi] *= np.linspace(0,1,fi)[:,None]
        x[-fo:] *= np.linspace(1,0,fo)[:,None]
        wav = path.replace(".mp3", ".wav")
        import wave
        with wave.open(wav, "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(x,-1,1)*32767).astype(np.int16).tobytes())
        subprocess.run(["ffmpeg","-y","-v","error","-i",wav,"-codec:a","libmp3lame",
                        "-b:a",bitrate,path], check=True)
        os.remove(wav)
        print("song", os.path.basename(path))

NOTE = lambda midi: 440*2**((midi-69)/12)

def song_afrobeats(path, bars=16, bpm=112):
    """'Area People Shine' — original Afrobeats groove, F major."""
    beat = 60/bpm; dur = bars*4*beat + 1.5
    tr = Track(dur)
    chords = [[53,57,60],[50,53,57],[46,50,53],[48,52,55]]  # F Dm Bb C
    bassline = [41,41,38,36]
    melody = [65,69,72,69, 65,64,65,69, 70,69,65,64, 65,69,72,74]
    for bar in range(bars):
        t0 = bar*4*beat; ch = chords[bar % 4]
        for b in range(4):
            tr.add(kick(0.85), t0+b*beat)
            if b in (1,3): tr.add(snare(0.34), t0+b*beat)
            for s8 in range(2):
                tr.add(hat(0.13 if s8 else 0.18), t0+(b+s8*0.5)*beat, pan=0.25)
                tr.add(shaker(0.10), t0+(b+s8*0.5+0.25)*beat, pan=-0.3)
        tr.add(conga(196,0.2), t0+1.5*beat, pan=-0.4)
        tr.add(conga(262,0.18), t0+3.5*beat, pan=0.4)
        tr.add(conga(220,0.14), t0+2.75*beat, pan=0.1)
        root = bassline[bar % 4]
        for step, off in [(0,0),(0.75,0),(1.5,12),(2.0,0),(2.75,7),(3.5,10)]:
            tr.add(tone(NOTE(root+off), 0.32, "tri", 0.34), t0+step*beat)
        for i, m in enumerate(ch):
            tr.add(rhodes(NOTE(m+12), beat*3.6, 0.11), t0+i*0.02, pan=-0.2+i*0.2)
        if bar >= 2:
            for i in range(4):
                m = melody[(bar*2+i) % len(melody)]
                tr.add(pluck(NOTE(m+12), 0.45, 0.13), t0+(i+0.5)*beat, pan=0.3)
    tr.finish(path)

def song_highlife(path, bars=14, bpm=98):
    """'Morning Market' — original highlife guitar feel, G major."""
    beat = 60/bpm; dur = bars*4*beat + 1.5
    tr = Track(dur)
    chords = [[55,59,62],[52,55,59],[48,52,55],[50,54,57]]  # G Em C D
    bassline = [43,40,36,38]
    for bar in range(bars):
        t0 = bar*4*beat; ch = chords[bar % 4]
        for b in range(4):
            if b in (0,2): tr.add(kick(0.6), t0+b*beat)
            if b in (1,3): tr.add(snare(0.22), t0+b*beat)
            for s8 in range(2): tr.add(shaker(0.11), t0+(b+s8*0.5)*beat, pan=0.3)
        tr.add(conga(175,0.16), t0+0.5*beat, pan=-0.35)
        tr.add(conga(233,0.15), t0+2.5*beat, pan=0.35)
        root = bassline[bar % 4]
        for step, off in [(0,0),(1,7),(2,12),(3,7)]:
            tr.add(tone(NOTE(root+off), 0.4, "tri", 0.3), t0+step*beat)
        # interlocking guitar arpeggio
        arp = [ch[0]+12, ch[1]+12, ch[2]+12, ch[1]+19, ch[2]+12, ch[1]+12, ch[0]+19, ch[1]+12]
        for i, m in enumerate(arp):
            tr.add(pluck(NOTE(m), 0.55, 0.15), t0+i*0.5*beat, pan=-0.25 if i%2 else 0.25)
        for i, m in enumerate(ch):
            tr.add(rhodes(NOTE(m), beat*3.4, 0.08), t0, pan=-0.15+i*0.15)
        if bar >= 4 and bar % 2 == 0:  # horn-ish stab answer
            for m in ch:
                tr.add(tone(NOTE(m+12), 0.35, "saw", 0.045), t0+3*beat, pan=0.1)
    tr.finish(path)

def song_amapiano(path, bars=16, bpm=112):
    """'Street Wave Groove' — original amapiano-flavoured, A minor."""
    beat = 60/bpm; dur = bars*4*beat + 1.5
    tr = Track(dur)
    chords = [[57,60,64],[53,57,60],[55,59,62],[52,55,59]]  # Am F G Em
    logroots = [45,41,43,40]
    for bar in range(bars):
        t0 = bar*4*beat; ch = chords[bar % 4]
        for b in range(4):
            tr.add(kick(0.8), t0+b*beat)
            for s16 in range(4):
                if (b*4+s16) % 2 == 0: tr.add(shaker(0.09), t0+(b+s16*0.25)*beat, pan=0.35)
            tr.add(hat(0.12), t0+(b+0.5)*beat, pan=-0.3)
        root = logroots[bar % 4]
        for step, off in [(0,0),(1.5,0),(2.5,3),(3.5,10)]:
            tr.add(logdrum(NOTE(root+off), 0.5), t0+step*beat)
        for i, m in enumerate(ch):
            tr.add(rhodes(NOTE(m+12), beat*3.8, 0.12), t0+i*0.015, pan=-0.2+i*0.2)
        if bar >= 2:
            for i, off in enumerate([0, 3, 7, 12, 10, 7]):
                tr.add(pluck(NOTE(ch[0]+24+off), 0.5, 0.09), t0+(0.5+i*0.5)*beat, pan=0.2)
    tr.finish(path)

def jingle(path, notes, bpm=120):
    beat = 60/bpm; tr = Track(len(notes)*beat + 1.6)
    for i, m in enumerate(notes):
        tr.add(pluck(NOTE(m), 0.7, 0.2), i*beat, pan=0.15)
        tr.add(rhodes(NOTE(m-12), 0.9, 0.12), i*beat, pan=-0.15)
        if i % 2 == 0: tr.add(kick(0.5), i*beat)
        tr.add(shaker(0.1), i*beat+beat/2, pan=0.3)
    tr.finish(path, "80k")

def bed(path, root=53, bpm=100, bars=8):
    beat = 60/bpm; tr = Track(bars*4*beat + 0.5)
    chords = [[root,root+4,root+7],[root-3,root,root+4],[root-7,root-3,root],[root-5,root-1,root+2]]
    for bar in range(bars):
        t0 = bar*4*beat
        for i, m in enumerate(chords[bar % 4]):
            tr.add(rhodes(NOTE(m+12), beat*3.8, 0.10), t0, pan=-0.2+i*0.2)
        tr.add(tone(NOTE(root-12), beat*3.5, "tri", 0.16), t0)
        for b in range(4): tr.add(shaker(0.05), t0+b*beat+beat/2, pan=0.3)
    tr.finish(path, "64k")

# ---------------- voices ----------------
F_PRES = "avocado_v2:vg_ng_f23"   # Nigerian, exuberant
M_PRES = "avocado_v2:vg_ng_m27"   # Nigerian, joyful
F_NEWS = "avocado_v2:vg_ng_f04"   # Nigerian, confident
M_TRAF = "avocado_v2:vg_ng_m30"   # Nigerian, excited full
F_WARM = "avocado_v2:vg_ng_f51"   # Nigerian, warm
M_RICH = "avocado_v2:vg_ng_m23"   # Nigerian, rich
F_AD   = "avocado_v2:vg_ng_f06"   # Nigerian, brassy direct
M_AD   = "avocado_v2:vg_ng_m33"   # Nigerian, smooth

SEGMENTS = [
    ("id-area", F_PRES,
     "Area FM, one oh one point five! Your street, your market, your music. Na we dey run the area!"),
    ("presenter-morning", F_PRES,
     "Good morning, my people! Na your girl Adaeze, live for Area FM. Shops don open, market women don arrange their stalls, and the whole area dey move. "
     "Whether you dey for shop, for bus, or for house, make we start this day with correct music and correct information. No touch that dial!"),
    ("presenter-link", M_PRES,
     "You still dey with Tunde for Area FM, one oh one point five. That last jam na for everybody wey dey hustle for this area. "
     "Send your shout-out, tell us which shop you dey, and we go hail you for radio. More music dey come, after this small break."),
    ("presenter-requests", M_PRES,
     "Request line don open, my people! Which song you wan hear? Call us, text us, or just shout am for your neighbour, e go reach us. "
     "Meanwhile, make una patronise the small shops for our area. Na dem be the real engine of this street."),
    ("news", F_NEWS,
     "Area FM news. Council workers don begin repair the bad portion for main junction road, and dem say work go finish before weekend. "
     "For market side, traders don agree to keep the walkways clear so customers fit pass well. "
     "And for sports, our area boys win their street football match yesterday, two goals to one. Na so e be for news this hour."),
    ("weather", F_WARM,
     "Weather report for the area. Sun go shine well this morning, so make una drink water and no forget your cap. "
     "By afternoon, small cloud fit gather, and rain fit fall for some places. If you dey dry clothes outside, shine your eye. "
     "Evening go cool small. Na the weather be that."),
    ("market", M_RICH,
     "Market price check, Area FM. Garri still dey move well for market, and the price don calm down small. "
     "Rice sellers say new stock don land. Tomato and pepper dey plenty this week, so na good time to buy. "
     "Bread bakers promise say fresh loaf go reach shops before afternoon. Remember, price fit differ from shop to shop, so shine your eye and buy where dem treat you well."),
    ("traffic", M_TRAF,
     "Traffic update, my people! Main junction dey slow small this morning, as buses dey load for roadside. "
     "If you fit use the back street, you go save time. Okada riders, abeg, make una no rush, road no dey run. "
     "For the market side, movement dey free. Drive safe, reach safe. Na Tunde be that, for Area FM traffic."),
    ("advert-garri", F_AD,
     "Mama Fresh Garri! Clean, dry, and ready for soak or swallow. No sand, no story. "
     "Ask for Mama Fresh Garri for your nearest shop today. Mama Fresh, the garri wey no dey disappoint!"),
    ("advert-phone", M_AD,
     "Your phone screen don crack? Battery dey swell? No fear. Sharp Sharp Phone Repairs go fix am while you wait. "
     "Original parts, honest price, and dem go give you receipt. Sharp Sharp, for main junction. Your phone go sharp again!"),
    ("advert-mart", F_PRES,
     "Naija Mart don open for the area! Fresh bread, cold drinks, noodles, garri, rice, and everything your house need, for one shop. "
     "Friendly price, clean shop, and dem go greet you well. Naija Mart, your neighbourhood supermarket. Come and see for yourself!"),
    ("advert-suya", F_AD,
     "When evening reach, na one place sure pass. Baba Suya Spot! Hot suya, soft masa, and cold drink to wash am down. "
     "Baba Suya Spot, by the junction. Come hungry, go home happy!"),
    ("id-highlife", M_RICH,
     "Highlife Gold, ninety eight point one. The sound of yesterday, still sweet today."),
    ("presenter-highlife", M_RICH,
     "Welcome to Highlife Gold. Na your host, Uncle Bayo. Make we slow down small, remember where we come from, "
     "and enjoy the guitar wey dey talk. If your papa dey near, call am make e come listen. This one na for the elders, and for the young ones wey get taste."),
    ("id-street", M_TRAF,
     "Street Wave, one oh five point three! The wave wey dey move the street!"),
    ("presenter-street", M_TRAF,
     "Street Wave, we dey outside! Na DJ Kolo be this, and the energy no go drop. "
     "Shout out to every shop owner, every rider, every student wey dey push. Turn the volume up, make the whole street hear am!"),
]

PODCAST_SCRIPT = """Adaeze: Welcome to Market Talk, the small podcast for people wey dey run shop and people wey love them. Na Adaeze be this.
Tunde: And na Tunde. Today we dey talk about wetin make customers come back to one small shop.
Adaeze: For me, na how dem greet you. If shop owner smile and remember your name, you go return, even if price be the same.
Tunde: True talk. But make we no lie, price matter too. If your neighbour dey sell cheaper, customer go waka. So arrange your price well, and make your shelf full.
Adaeze: Clean shop join am. Nobody wan buy food for dirty place. Sweep your floor, mop your water, arrange your goods. Small small things, na im dey build trust.
Tunde: And when NEPA take light, no panic. Generator, torch, or just calm down and gist with your customers. People remember how you treat them for hard time.
Adaeze: Na so. Small shop, big heart. Na Market Talk be that for today. Make una support local shops for our area.
Tunde: We go see una next time. Bye bye, my people!"""

def tts(text, voice, out):
    subprocess.run(["/opt/hatch/bin/tts", "speak", "--voice", voice,
                    "--language", "en", "--output", out, "--text-stdin"],
                   input=text.encode(), check=True, capture_output=True)
    print("voice", os.path.basename(out))

def mix_bed(voice_mp3, bed_mp3, out, bed_vol=0.16):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", voice_mp3,
                    "-stream_loop", "-1", "-i", bed_mp3,
                    "-filter_complex",
                    f"[1:a]volume={bed_vol}[bed];[0:a][bed]amix=inputs=2:duration=first:dropout_transition=0,alimiter=limit=0.92[a]",
                    "-map", "[a]", "-codec:a", "libmp3lame", "-b:a", "80k", out], check=True)

def main():
    np.random.seed(7)
    # music
    song_afrobeats(os.path.join(OUT, "song-area-shine.mp3"))
    song_highlife(os.path.join(OUT, "song-morning-market.mp3"))
    song_amapiano(os.path.join(OUT, "song-street-wave.mp3"))
    jingle(os.path.join(TMP, "jingle-area-bed.mp3"), [65, 69, 72, 74, 72, 69])
    jingle(os.path.join(TMP, "jingle-highlife-bed.mp3"), [67, 71, 74, 71])
    jingle(os.path.join(TMP, "jingle-street-bed.mp3"), [69, 72, 76, 79, 76])
    bed(os.path.join(TMP, "bed-talk.mp3"), root=53)
    bed(os.path.join(TMP, "bed-news.mp3"), root=50, bpm=92)
    bed(os.path.join(TMP, "bed-ad.mp3"), root=55, bpm=116)

    bed_for = {"news": ("bed-news.mp3", 0.10), "weather": ("bed-news.mp3", 0.10),
               "market": ("bed-talk.mp3", 0.13), "traffic": ("bed-talk.mp3", 0.13)}
    for name, voice, text in SEGMENTS:
        raw = os.path.join(TMP, name + "-voice.mp3")
        tts(text, voice, raw)
        out = os.path.join(OUT, name + ".mp3")
        if name.startswith("id-"):
            bedf = {"id-area": "jingle-area-bed.mp3", "id-highlife": "jingle-highlife-bed.mp3",
                    "id-street": "jingle-street-bed.mp3"}[name]
            mix_bed(raw, os.path.join(TMP, bedf), out, 0.5)
        elif name.startswith("advert-"):
            mix_bed(raw, os.path.join(TMP, "bed-ad.mp3"), out, 0.20)
        elif name in bed_for:
            mix_bed(raw, os.path.join(TMP, bed_for[name][0]), out, bed_for[name][1])
        elif name.startswith("presenter-"):
            mix_bed(raw, os.path.join(TMP, "bed-talk.mp3"), out, 0.15)
        else:
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw,
                            "-codec:a", "libmp3lame", "-b:a", "80k", out], check=True)

    # podcast segment (two hosts)
    script = os.path.join(TMP, "market-talk.txt")
    with open(script, "w") as f: f.write(PODCAST_SCRIPT)
    raw = os.path.join(TMP, "podcast-voice.mp3")
    subprocess.run(["/opt/hatch/bin/tts", "synthesize-script", "--script", script,
                    "--speaker", f"Adaeze={F_PRES}", "--speaker", f"Tunde={M_PRES}",
                    "--output", raw], check=True, capture_output=True)
    print("voice podcast-market-talk.mp3")
    mix_bed(raw, os.path.join(TMP, "bed-talk.mp3"),
            os.path.join(OUT, "podcast-market-talk.mp3"), 0.07)

    # vocal hook over the Afrobeats song chorus feel: short chant intro
    hook_raw = os.path.join(TMP, "hook-voice.mp3")
    tts("Area people! Make we shine, shine, shine!", F_PRES, hook_raw)
    song = os.path.join(OUT, "song-area-shine.mp3")
    mixed = os.path.join(TMP, "song-area-shine-hook.mp3")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", song, "-i", hook_raw,
                    "-filter_complex",
                    "[1:a]adelay=8500|8500,volume=0.9[hook];[0:a][hook]amix=inputs=2:duration=first:dropout_transition=0,alimiter=limit=0.92[a]",
                    "-map", "[a]", "-codec:a", "libmp3lame", "-b:a", "96k", mixed], check=True)
    import shutil; shutil.move(mixed, song)
    print("done")

if __name__ == "__main__":
    main()
