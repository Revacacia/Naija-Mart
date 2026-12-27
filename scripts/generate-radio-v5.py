#!/usr/bin/env python3
"""Area FM Morning Cruise: eight streamed scene files.

Original script in docs/radio/morning-cruise.md, written in
clear standard English throughout. Hosts Tobi (male) and Kemi (female)
carry the show, with a station announcer for the opening jingle, an
advert announcer for a fictional product, and a news reader for the
city news. Scene 6 only introduces "Pass It Round" by Not So Really; the song
itself is not embedded, so the game playlist can play the existing
song file immediately after the introduction.

Reuses generate-radio-v3.py by import (numpy beds/stings, TTS wrapper,
duration and loudnorm mastering) and the per-speaker clip approach of
generate-radio-v4.py. Speech is synthesised at TTS speed 92 over a low
bed, with the station motif louder at the head and tail of each scene,
then loudness-normalised and mastered at 96k into public/audio/radio/.
"""
import concurrent.futures
import importlib.util
import os
import subprocess
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location(
    "radio_v3", os.path.join(HERE, "generate-radio-v3.py"))
v3 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(v3)

TMP = "/tmp/city-radio-v5"
os.makedirs(TMP, exist_ok=True)
os.makedirs(v3.OUT, exist_ok=True)
v3.TMP = TMP
SR = v3.SR

# Distinct Nigerian voices, all proven clear in the earlier radio sets.
TOBI = v3.M_PRES        # male host
KEMI = v3.F_PRES        # female host
ANNOUNCER = v3.F_WARM   # station jingle voice
ADVERT = v3.F_AD        # bright advert announcer
NEWS = v3.F_NEWS        # news reader

# Each scene: output name, bed settings, and (speaker, voice, gap, text)
# lines. Gaps are the silence before each line, in seconds.
SCENES = [
    dict(
        name="show-morning-cruise-opening",
        style="afro", bpm=116, root=53, motif=[65, 69, 72, 76],
        intro=2.0, head_vol=0.42, bed_vol=0.06,
        bright_until=0, bright_vol=0.18,
        lines=[
            ("Announcer", ANNOUNCER, 0.00,
             "Area FM, one zero one point five. The Morning Cruise, "
             "with Tobi and Kemi. Start your day with clear news, good "
             "music, and friendly conversation."),
            ("Tobi", TOBI, 0.30,
             "Good morning, everyone. I am Tobi, and welcome to the "
             "The Morning Cruise on Area FM."),
            ("Kemi", KEMI, 0.22,
             "And I am Kemi. Whether you are at home, at work, in a "
             "bus, or opening your shop, we are pleased to keep you "
             "company this morning."),
            ("Tobi", TOBI, 0.22,
             "Today we will share entertainment news, a conversation "
             "about city life and small business, the main news, "
             "listener greetings, and the weather."),
            ("Kemi", KEMI, 0.22,
             "Please stay with us, enjoy the music, and start your day "
             "with a clear mind and a hopeful heart."),
        ],
    ),
    dict(
        name="show-morning-cruise-gist",
        style="afro", bpm=112, root=55, motif=[67, 72, 76, 79],
        intro=1.4, head_vol=0.36, bed_vol=0.055,
        lines=[
            ("Kemi", KEMI, 0.00,
             "It is time for our entertainment update. The City "
             "Festival has announced that local singers, dancers, and "
             "film makers will take a leading place in this year's "
             "programme."),
            ("Tobi", TOBI, 0.22,
             "That is good news for young artists in the city. The "
             "festival will also hold free workshops for students who "
             "want to learn music production, acting, and stage "
             "design."),
            ("Kemi", KEMI, 0.22,
             "A new community theatre group will present its first "
             "play at the central hall this weekend. The story follows "
             "two neighbours who learn to solve a problem together."),
            ("Tobi", TOBI, 0.22,
             "Tickets for students will cost less than regular "
             "tickets, and families are welcome. Please arrive early, "
             "because the hall is expected to fill quickly."),
            ("Kemi", KEMI, 0.22,
             "And later in this programme, we will play Pass It Round by Not So Really, a song that many listeners have "
             "requested this week."),
        ],
    ),
    dict(
        name="show-morning-cruise-advert",
        style="piano", bpm=114, root=57, motif=[69, 73, 76, 81],
        intro=1.4, head_vol=0.40, bed_vol=0.055,
        bright_until=0, bright_vol=0.14,
        lines=[
            ("Advert announcer", ADVERT, 0.00,
             "Are busy mornings making breakfast difficult? Try "
             "Golden Morning Oat Drink. It is smooth, filling, and "
             "ready in one minute. Add cold water, stir well, and "
             "enjoy a warm taste of oats, milk, and honey. Golden "
             "Morning Oat Drink. A simple start to a busy day."),
            ("Tobi", TOBI, 0.30,
             "Kemi, that advert makes breakfast sound very easy."),
            ("Kemi", KEMI, 0.20,
             "It does, Tobi. A good breakfast can help us think "
             "clearly and work with energy, especially on a long "
             "morning."),
            ("Tobi", TOBI, 0.20,
             "That is true. Please eat well before you leave home, "
             "and remember to drink enough water during the day."),
        ],
    ),
    dict(
        name="show-morning-cruise-conversation",
        style="afro", bpm=104, root=53, motif=[65, 69, 72, 76],
        intro=1.4, head_vol=0.34, bed_vol=0.045,
        lines=[
            ("Tobi", TOBI, 0.00,
             "Our main conversation today is about city life and the "
             "small businesses that help our neighbourhoods grow."),
            ("Kemi", KEMI, 0.22,
             "When I walk through the city in the morning, I see bread "
             "sellers, tailors, phone repairers, food sellers, and "
             "shop owners preparing for the day. Each person is "
             "building something with care."),
            ("Tobi", TOBI, 0.22,
             "Many of these businesses start with very little money. "
             "The owner must buy stock, pay rent, serve customers, and "
             "still keep careful records at the end of the day."),
            ("Kemi", KEMI, 0.22,
             "Good records are important. A shop owner should know "
             "which products sell quickly, which products remain on "
             "the shelf, and how much money is needed for the next "
             "order."),
            ("Tobi", TOBI, 0.22,
             "Customer care also matters. A friendly greeting, a fair "
             "price, and a clean shop can bring people back again and "
             "again."),
            ("Kemi", KEMI, 0.22,
             "I agree. Trust is valuable. If a customer receives the "
             "correct change and a good product, that customer will "
             "often tell friends and family about the shop."),
            ("Tobi", TOBI, 0.22,
             "City life can be busy and sometimes difficult. Transport "
             "may be slow, prices may change, and the weather may "
             "interrupt our plans. Still, people continue to help one "
             "another."),
            ("Kemi", KEMI, 0.22,
             "A neighbour may watch a shop for a few minutes. A driver "
             "may wait for an older passenger. A teacher may stay "
             "after school to help a student. These small actions make "
             "the city stronger."),
            ("Tobi", TOBI, 0.22,
             "For anyone starting a business, our message today is "
             "simple. Begin with what you have, learn from your "
             "customers, keep your records clear, and improve one step "
             "at a time."),
            ("Kemi", KEMI, 0.22,
             "And for customers, please support the honest small "
             "businesses near you when you can. Your purchase may help "
             "a family, create work for a young person, and keep your "
             "street active."),
        ],
    ),
    dict(
        name="show-morning-cruise-news",
        style="news", bpm=100, root=50, motif=[62, 69, 74],
        intro=1.6, head_vol=0.38, bed_vol=0.04, energy=0.55,
        lines=[
            ("Tobi", TOBI, 0.00,
             "Now, let us listen to the main city news."),
            ("News reader", NEWS, 0.30,
             "Good morning. City council workers have begun repairs on "
             "the main junction road. Drivers are advised to use the "
             "market road during busy hours and to follow the "
             "directions of traffic officers."),
            ("News reader", NEWS, 0.24,
             "The central library will open for longer hours this "
             "month to support students preparing for examinations. "
             "Reading rooms will remain open in the evening, and staff "
             "will offer free study guidance."),
            ("News reader", NEWS, 0.24,
             "Traders at the central market have agreed to keep "
             "walkways clear for customers. Market leaders say clear "
             "paths will make shopping safer and easier for older "
             "people and children."),
            ("News reader", NEWS, 0.24,
             "Finally, health workers will visit community centres "
             "this week to provide free blood pressure checks and "
             "advice about clean drinking water. That is the city news "
             "this morning."),
            ("Kemi", KEMI, 0.30,
             "Thank you. Please drive carefully near the road repairs, "
             "and allow extra time for your journey today."),
        ],
    ),
    dict(
        name="show-morning-cruise-music",
        style="afro", bpm=116, root=53, motif=[65, 69, 72, 77],
        intro=1.6, head_vol=0.42, bed_vol=0.07,
        lines=[
            ("Tobi", TOBI, 0.00,
             "It is time for music on The Morning Cruise."),
            ("Kemi", KEMI, 0.20,
             "Our next song is Pass It Round, performed by Not So "
             "Really. It is a bright song about sharing good "
             "things and looking after one another."),
            ("Tobi", TOBI, 0.20,
             "Wherever you are listening, we hope this song gives you "
             "energy for the rest of the morning."),
            ("Kemi", KEMI, 0.20,
             "Please enjoy Pass It Round by Not So Really, here on Area FM."),
        ],
    ),
    dict(
        name="show-morning-cruise-shoutouts",
        style="afro", bpm=110, root=55, motif=[67, 72, 76, 79],
        intro=1.4, head_vol=0.36, bed_vol=0.05,
        lines=[
            ("Kemi", KEMI, 0.00,
             "Now we will read some greetings from our listeners."),
            ("Tobi", TOBI, 0.22,
             "Amina sends a warm greeting to her mother and thanks her "
             "for preparing breakfast before school every day."),
            ("Kemi", KEMI, 0.20,
             "Chinedu greets the workers at the central market and "
             "wishes them a safe and successful day."),
            ("Tobi", TOBI, 0.20,
             "Mrs Bello sends encouragement to her students. She says, "
             "please read a little every day, ask questions, and "
             "believe in your ability to learn."),
            ("Kemi", KEMI, 0.20,
             "Emeka greets his friends at the bus stop and thanks the "
             "drivers who take people to work and school each morning."),
            ("Tobi", TOBI, 0.20,
             "Funke sends a special greeting to her sister, who has "
             "just opened a small tailoring shop. She wishes her many "
             "happy customers."),
            ("Kemi", KEMI, 0.22,
             "Thank you to everyone who sent a message. We appreciate "
             "you for listening to Area FM and for sharing your kind "
             "words with the city."),
        ],
    ),
    dict(
        name="show-morning-cruise-weather-signoff",
        style="high", bpm=102, root=55, motif=[67, 71, 74, 79],
        intro=1.4, head_vol=0.36, bed_vol=0.05,
        lines=[
            ("Tobi", TOBI, 0.00,
             "Before we close, here is the weather for today."),
            ("Kemi", KEMI, 0.22,
             "The morning will be bright and warm, with sunshine "
             "across most parts of the city. Please drink water and "
             "wear a cap if you will be outside for a long time."),
            ("Tobi", TOBI, 0.22,
             "Clouds may gather in the afternoon, and light rain may "
             "fall in some areas. If you are drying clothes outside, "
             "please watch the sky and bring them in before the rain "
             "begins."),
            ("Kemi", KEMI, 0.22,
             "The evening should be cooler, with a gentle breeze. "
             "Drivers should take extra care if the roads become wet."),
            ("Tobi", TOBI, 0.28,
             "That brings us to the end of The Morning Cruise for "
             "today. I am Tobi."),
            ("Kemi", KEMI, 0.20,
             "And I am Kemi. Thank you for spending your morning with "
             "us on Area FM, one zero one point five."),
            ("Tobi", TOBI, 0.20,
             "Please be kind to one another, support honest work in "
             "your neighbourhood, and travel safely today."),
            ("Kemi", KEMI, 0.20,
             "We will return with more music, news, and conversation. "
             "Until then, goodbye, and have a wonderful day."),
        ],
    ),
]


def clip_pcm(path):
    """Decode a TTS clip to mono float PCM with gentle compression."""
    af = ("acompressor=threshold=-18dB:ratio=3:attack=5:release=120,"
          "volume=1.15")
    r = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", path, "-af", af,
         "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        check=True, capture_output=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)


def make_scene(scene):
    name = scene["name"]
    lines = scene["lines"]

    # Synthesise every line at speed 92 (v3.tts), a few at a time.
    raw_paths = []
    for i, (speaker, _voice, _gap, _text) in enumerate(lines):
        raw_paths.append(os.path.join(
            TMP, f"{name}-{i:02d}-{speaker.split()[0].lower()}.mp3"))

    def synth(i):
        _speaker, voice, _gap, text = lines[i]
        v3.tts(text, voice, raw_paths[i])

    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(synth, range(len(lines))))

    # Join the clips with small gaps; remember where each line ends so
    # the bed can stay brighter under a jingle or advert announcer.
    parts = []
    line_end = []
    cursor = 0.0
    for i, (speaker, _voice, gap, _text) in enumerate(lines):
        pcm = clip_pcm(raw_paths[i])
        if gap:
            parts.append(np.zeros(int(gap * SR)))
            cursor += gap
        parts.append(pcm)
        cursor += len(pcm) / SR
        line_end.append(cursor)
        print(f"  {name} {speaker}: {v3.duration(raw_paths[i]):.1f}s",
              flush=True)
    voice_pcm = np.concatenate(parts)
    voice_dur = len(voice_pcm) / SR

    voice_wav = os.path.join(TMP, name + "-voice.wav")
    with wave.open(voice_wav, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        stereo = np.repeat(np.clip(voice_pcm, -1, 1)[:, None], 2, axis=1)
        w.writeframes((stereo * 32767).astype(np.int16).tobytes())

    intro = scene["intro"]
    tail = 1.6
    total = intro + voice_dur + tail
    back_wav = os.path.join(TMP, name + "-back.wav")
    v3.sting_track(total, scene["bpm"], scene["root"], scene["style"],
                   scene["motif"],
                   energy=scene.get("energy", 1.0)).write_wav(back_wav)

    # Bed level over time: motif head, optional brighter stretch under
    # the jingle or advert line, low bed under the talk, motif tail.
    head_vol = scene["head_vol"]
    bed_vol = scene["bed_vol"]
    tail_start = total - tail
    if "bright_until" in scene:
        bright_end = intro + line_end[scene["bright_until"]]
        bright_vol = scene["bright_vol"]
        bed_expr = (
            f"if(lt(t,{intro:.2f}),{head_vol},"
            f"if(lt(t,{bright_end:.2f}),{bright_vol},"
            f"if(gt(t,{tail_start:.2f}),0.22,{bed_vol})))")
    else:
        bed_expr = (
            f"if(lt(t,{intro:.2f}),{head_vol},"
            f"if(gt(t,{tail_start:.2f}),0.22,{bed_vol}))")

    mix = os.path.join(TMP, name + "-mix.wav")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", back_wav, "-i", voice_wav,
         "-filter_complex",
         f"[0:a]volume='{bed_expr}':eval=frame[bed];"
         f"[1:a]adelay={int(intro * 1000)}|{int(intro * 1000)}[v];"
         "[bed][v]amix=inputs=2:duration=first:dropout_transition=0,"
         "alimiter=limit=0.94[a]",
         "-map", "[a]", mix], check=True)
    out = os.path.join(v3.OUT, name + ".mp3")
    v3.master(mix, out, "96k")
    words = sum(len(text.split()) for *_rest, text in lines)
    print(f"{name}.mp3 words={words} voice={voice_dur:.1f}s "
          f"total={v3.duration(out):.2f}s", flush=True)
    return out


def main():
    # Optional arguments regenerate only the named scenes, e.g.
    # python3 scripts/generate-radio-v5.py show-morning-cruise-opening
    import sys
    only = set(sys.argv[1:])
    scenes = [s for s in SCENES if not only or s["name"] in only]
    missing = only - {s["name"] for s in scenes}
    if missing:
        raise SystemExit(f"unknown scene(s): {', '.join(sorted(missing))}")
    outs = [make_scene(scene) for scene in scenes]
    total = sum(v3.duration(out) for out in outs)
    print(f"done: {len(outs)} scenes, total runtime {total:.1f}s "
          f"({total / 60:.1f} minutes)")


if __name__ == "__main__":
    main()
