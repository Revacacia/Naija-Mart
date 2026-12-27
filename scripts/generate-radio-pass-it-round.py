#!/usr/bin/env python3
"""Add "Pass It Round" by Not So Really to the Area FM radio set.

Three outputs in public/audio/radio/:
  song-pass-it-round.mp3   full uploaded song, transcoded to 128k MP3,
                           cover art stripped, title/artist metadata set,
                           loudnorm-mastered like the other radio songs
                           (loudnorm=I=-14:TP=-1.5:LRA=11, 44.1kHz).
  intro-pass-it-round.mp3  Tobi and Kemi talk about the song before it
                           plays (ordinary moments, passing joy around)
                           and name the title and artist.
  back-pass-it-round.mp3   Tobi and Kemi back-announce it afterwards
                           (hope, a helping hand) and point listeners
                           to what is coming up next.

Presenter voices and production match the Morning Cruise show in
generate-radio-v5.py: Tobi is v3.M_PRES (avocado_v2:vg_ng_m27, male),
Kemi is v3.F_PRES (avocado_v2:vg_ng_f23, female), speech synthesised
at TTS speed 92 in clear standard English over a low composed bed,
loudness-normalised and mastered at 96k. The dialogue scenes reuse
v5.make_scene unchanged; only the song needs its own transcode step.

Usage: python3 scripts/generate-radio-pass-it-round.py [source.mp3]
The source defaults to ~/workspace/user/files/Pass_It_Round.mp3.
"""
import importlib.util
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
OUT = os.path.join(ROOT, "public", "audio", "radio")

_spec = importlib.util.spec_from_file_location(
    "radio_v5", os.path.join(HERE, "generate-radio-v5.py"))
v5 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(v5)
v3 = v5.v3

TMP = "/tmp/city-radio-pass-it-round"
os.makedirs(TMP, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
v5.TMP = TMP
v3.TMP = TMP

TITLE = "Pass It Round"
ARTIST = "Not So Really"
DEFAULT_SOURCE = os.path.join(ROOT, "..", "user", "files",
                              "Pass_It_Round.mp3")

TOBI = v5.TOBI   # avocado_v2:vg_ng_m27, male host
KEMI = v5.KEMI   # avocado_v2:vg_ng_f23, female host

SCENES = [
    dict(
        name="intro-pass-it-round",
        style="afro", bpm=112, root=53, motif=[65, 69, 72, 76],
        intro=1.2, head_vol=0.36, bed_vol=0.055,
        lines=[
            ("Tobi", TOBI, 0.00,
             "Kemi, a good life is not only made of big moments. "
             "It can be breakfast with family, a friend who saves "
             "you a seat, or laughter in a full room."),
            ("Kemi", KEMI, 0.22,
             "That is the heart of our next song: ordinary days, "
             "shared joy, and passing a little hope to someone "
             "else."),
            ("Tobi", TOBI, 0.22,
             "So make a little space and sing along. Here is "
             "Pass It Round, by Not So Really."),
        ],
    ),
    dict(
        name="back-pass-it-round",
        style="afro", bpm=112, root=55, motif=[67, 72, 76, 79],
        intro=1.2, head_vol=0.36, bed_vol=0.055,
        lines=[
            ("Kemi", KEMI, 0.00,
             "That was Pass It Round, by Not So Really. I love "
             "its reminder that there is enough joy in the "
             "little things."),
            ("Tobi", TOBI, 0.22,
             "And when we have a little hope, or a helping hand "
             "to offer, we pass it round to family, friends, and "
             "neighbours."),
            ("Kemi", KEMI, 0.22,
             "Beautifully said, Tobi. Stay tuned, because more "
             "music and friendly conversation are coming up next "
             "on Area FM."),
        ],
    ),
]


def make_song(source):
    """Full song at 128k, cover art stripped, house loudnorm master.

    Same mastering filter as v3.master (used for every other radio
    song), plus: audio stream only (-vn drops the attached cover
    picture), all inherited metadata dropped, then title/artist set
    explicitly so the file carries exactly "Pass It Round" /
    "Not So Really".
    """
    if not os.path.isfile(source):
        raise SystemExit(f"source song not found: {source}")
    out = os.path.join(OUT, "song-pass-it-round.mp3")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", source,
         "-map", "0:a:0", "-vn", "-map_metadata", "-1",
         "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100",
         "-codec:a", "libmp3lame", "-b:a", "128k", "-ac", "2",
         "-metadata", f"title={TITLE}",
         "-metadata", f"artist={ARTIST}",
         "-id3v2_version", "3", out], check=True)
    print(f"song-pass-it-round.mp3 total={v3.duration(out):.2f}s "
          f"(source {v3.duration(source):.2f}s)", flush=True)
    return out


def main():
    source = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_SOURCE
    outs = [make_song(source)]
    outs += [v5.make_scene(scene) for scene in SCENES]
    for out in outs:
        print(f"{os.path.basename(out)}: {v3.duration(out):.2f}s, "
              f"{os.path.getsize(out) / 1024:.0f} KiB")
    print("done")


if __name__ == "__main__":
    main()
