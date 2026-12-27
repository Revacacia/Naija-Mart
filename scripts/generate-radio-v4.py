#!/usr/bin/env python3
"""City radio v4: song presenter intros, back-announces, live talk show.

Extends generate-radio-v3.py (imported, not copied): Nigerian TTS voices
via /opt/hatch/bin/tts over numpy-composed beds, ffmpeg loudnorm master
at 96k into public/audio/radio/. Adds, per song, a presenter intro
(~7-10s, title + artist + station vibe over a soft bed) and a
back-announce (~8-11s, "That was..." + generic up-next tease: more
music/news/traffic, stay with us, request line), plus one multi-person
live talk show (~60-80s): host Adaeze, co-host Tunde, phone caller
Blessing (band-pass filtered like a phone line) and studio guest
market woman Mama Risikat debating market prices vs rent / small
business survival, with interruptions and laughter in the script,
an intro sting and a low bed under the talk. Per-speaker TTS clips
are concatenated with small gaps (tighter where someone interrupts).

All presenter and talk speech is plain, standard English (Nigerian
names and market context kept), spoken slowly at TTS speed 92 over a
low music bed so every word is easy to understand. Song titles in
speech are the English titles; existing file names are kept.
"""
import importlib.util, os, subprocess, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location(
    "radio_v3", os.path.join(HERE, "generate-radio-v3.py"))
v3 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(v3)

TMP = "/tmp/city-radio-v4"
os.makedirs(TMP, exist_ok=True)
os.makedirs(v3.OUT, exist_ok=True)
v3.TMP = TMP  # make_item writes its voice/bed/mix scratch here
SR = v3.SR

# Clear-speech TTS: wrap/replace v3.tts within this module only.
# v3.make_item resolves tts() in the v3 module namespace, and make_talk
# below calls v3.tts directly, so assigning here covers both paths.
# Speed 92 (default 100) gives presenters a slower, clearer delivery.
def _tts_clear(text, voice, out):
    subprocess.run(["/opt/hatch/bin/tts", "speak", "--voice", voice,
                    "--language", "en", "--speed", "92",
                    "--output", out, "--text-stdin"],
                   input=text.encode(), check=True, capture_output=True)
v3.tts = _tts_clear

F_PRES, M_PRES = v3.F_PRES, v3.M_PRES    # Adaeze / Tunde (Area FM)
F_WARM, M_RICH = v3.F_WARM, v3.M_RICH    # warm female / rich male (Highlife Gold)
M_TRAF, F_AD = v3.M_TRAF, v3.F_AD        # DJ Kolo (Street Wave) / bright female

# name, voice, text, style, bpm, root, motif -- presenter over soft bed
INTROS = [
 ("intro-city-dey-shine", F_PRES,
  "Good evening, city listeners. Here is a bright song for every street. "
  "Zara, with City Is Shining, on Area FM.",
  "afro", 116, 53, [65, 69, 72, 76]),
 ("intro-no-wahala", M_PRES,
  "Take a deep breath, and relax for a moment. "
  "Kola is here with No Worries, only on Area FM.",
  "afro", 108, 50, [62, 66, 69, 74]),
 ("intro-palm-wine-evening", F_WARM,
  "Slow down, and enjoy a calm evening with us. "
  "Uncle Bayo brings you Palm Wine Evening, on Highlife Gold.",
  "high", 98, 55, [67, 71, 74, 79]),
 ("intro-golden-guitar", M_RICH,
  "Golden guitar, and golden memories, for our listeners. "
  "Mama Nkechi takes us back in time, on Highlife Gold.",
  "high", 100, 53, [65, 69, 72, 77]),
 ("intro-wave-dey-move", M_TRAF,
  "Street Wave, please turn up the volume. DJ Kolo, featuring Zara, "
  "with The Wave Is Moving. Enjoy the music!",
  "piano", 112, 57, [69, 72, 76, 81]),
 ("intro-outside-tonight", M_TRAF,
  "Good evening, city listeners. We are outside tonight. "
  "Zara is here with Outside Tonight, on Street Wave.",
  "piano", 114, 55, [67, 72, 76, 79]),
]

BACKS = [
 ("back-city-dey-shine", F_PRES,
  "That was City Is Shining, by Zara. More music, news, and traffic "
  "are coming. The request line is open on Area FM.",
  "afro", 116, 53, [65, 69, 72, 76]),
 ("back-no-wahala", M_PRES,
  "That was No Worries, by Kola. More music, news, and traffic "
  "are coming. The request line is open on Area FM.",
  "afro", 108, 50, [62, 66, 69, 74]),
 ("back-palm-wine-evening", F_WARM,
  "That was Palm Wine Evening, by Uncle Bayo. More classic music, "
  "news, and traffic are coming. Please stay with us on Highlife Gold.",
  "high", 98, 55, [67, 71, 74, 79]),
 ("back-golden-guitar", M_RICH,
  "That was Golden Guitar, by Mama Nkechi. More music, news, and "
  "traffic are coming. The request line is open.",
  "high", 100, 53, [65, 69, 72, 77]),
 ("back-wave-dey-move", M_TRAF,
  "That was The Wave Is Moving, by DJ Kolo, featuring Zara. More "
  "music, news, and traffic are coming on Street Wave.",
  "piano", 112, 57, [69, 72, 76, 81]),
 ("back-outside-tonight", M_TRAF,
  "That was Outside Tonight, by Zara. More music, news, and traffic "
  "are coming. The request line is open on Street Wave.",
  "piano", 114, 55, [67, 72, 76, 79]),
]

# ---- live talk show: 4 distinct voices, market prices vs rent ----
# (speaker, voice, phone_filtered, gap_before_s, text)
# Tight gaps = interruption / quick reaction; laughter is spoken so
# the TTS actually performs it instead of reading a stage direction.
TALK = [
 ("Adaeze",       F_PRES, False, 0.00,
  "Welcome to City Talk Live on Area FM. I am Adaeze. Today, market prices and rent."),
 ("Tunde",        M_PRES, False, 0.22,
  "I am Tunde. Rent takes the profit before the market opens."),
 ("Adaeze",       F_PRES, False, 0.12,
  "Mama Risikat is here, a market seller for twenty years. Welcome, Mama."),
 ("Mama Risikat", F_WARM, False, 0.25,
  "Thank you. Tomato prices change, but rent never listens."),
 ("Tunde",        M_PRES, False, 0.18,
  "Exactly. Pepper prices rise and fall. Landlords never reduce rent."),
 ("Mama Risikat", F_WARM, False, 0.15,
  "Customers ask why rice costs more. Transport and rent raise the price."),
 ("Adaeze",       F_PRES, False, 0.25,
  "Caller Blessing, you are live. What is happening in your shop?"),
 ("Blessing",     F_AD,   True,  0.30,
  "Hello, I am Blessing. My rent doubled, but customers expect old prices."),
 ("Tunde",        M_PRES, False, 0.18,
  "Blessing, please, but..."),
 ("Mama Risikat", F_WARM, False, 0.05,   # interrupts Tunde
  "Tunde, let her finish. Higher prices drive customers away."),
 ("Blessing",     F_AD,   True,  0.15,
  "Thank you, Mama. We buy in bulk together. It saves money."),
 ("Adaeze",       F_PRES, False, 0.22,
  "Smart. Mama, is cooperative buying the answer?"),
 ("Mama Risikat", F_WARM, False, 0.18,
  "It helps, with honest prices. Trust also has value."),
 ("Tunde",        M_PRES, False, 0.10,
  "Ha ha! A proverb from Mama. I am writing it down."),
 ("Adaeze",       F_PRES, False, 0.22,
  "Support small businesses near you. They keep streets alive."),
 ("Mama Risikat", F_WARM, False, 0.12,
  "Landlords, please show mercy. A little kindness will not hurt you."),
 ("Adaeze",       F_PRES, False, 0.20,
  "Thank you, Mama and Blessing. Stay with us for more music."),
]

def clip_pcm(path, phone):
    """Decode a TTS clip to mono float32 PCM, studio- or phone-treated."""
    if phone:  # caller on a phone line: narrow band, a bit squashed
        af = ("highpass=f=300,lowpass=f=3400,"
              "acompressor=threshold=-16dB:ratio=4:attack=5:release=120,volume=1.15")
    else:      # studio mic: gentle compression only, no echo (clarity)
        af = ("acompressor=threshold=-18dB:ratio=3:attack=5:release=120,"
              "volume=1.1")
    r = subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", path, "-af", af,
                        "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                       check=True, capture_output=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)

def make_talk(name="show-talk-live"):
    parts = []
    for i, (speaker, voice, phone, gap, text) in enumerate(TALK):
        raw = os.path.join(TMP, f"{name}-{i:02d}-{speaker.split()[0].lower()}.mp3")
        v3.tts(text, voice, raw)
        if gap:
            parts.append(np.zeros(int(gap * SR)))
        parts.append(clip_pcm(raw, phone))
        print(f"  {speaker}: {v3.duration(raw):.1f}s", flush=True)
    voice_pcm = np.concatenate(parts)
    voice_wav = os.path.join(TMP, name + "-voice.wav")
    with wave.open(voice_wav, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        stereo = np.repeat(np.clip(voice_pcm, -1, 1)[:, None], 2, axis=1)
        w.writeframes((stereo * 32767).astype(np.int16).tobytes())

    intro_sting = 1.6           # bed plays up front, then ducks under talk
    total = intro_sting + len(voice_pcm) / SR + 1.1
    back_wav = os.path.join(TMP, name + "-back.wav")
    v3.sting_track(total, 112, 53, "afro", [65, 69, 72, 76]).write_wav(back_wav)
    mix = os.path.join(TMP, name + "-mix.wav")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", back_wav, "-i", voice_wav,
         "-filter_complex",
         # loud sting for the intro, low bed under the talk after that
         f"[0:a]volume='if(lt(t,{intro_sting}),0.40,0.08)':eval=frame[bed];"
         f"[1:a]adelay={int(intro_sting * 1000)}|{int(intro_sting * 1000)}[v];"
         "[bed][v]amix=inputs=2:duration=first:dropout_transition=0,"
         "alimiter=limit=0.94[a]",
         "-map", "[a]", mix], check=True)
    out = os.path.join(v3.OUT, name + ".mp3")
    v3.master(mix, out, "96k")
    print(f"{name}.mp3 words={sum(len(t.split()) for *_, t in TALK)} "
          f"total={v3.duration(out):.2f}s", flush=True)

def main():
    for name, voice, text, style, bpm, root, motif in INTROS:
        v3.make_item(name, voice, text, style, bpm, root, motif,
                     min_dur=7.0, max_dur=10.0, bed_vol=0.18)
    for name, voice, text, style, bpm, root, motif in BACKS:
        v3.make_item(name, voice, text, style, bpm, root, motif,
                     min_dur=8.0, max_dur=11.0, bed_vol=0.16)
    make_talk()
    print("done")

if __name__ == "__main__":
    main()
