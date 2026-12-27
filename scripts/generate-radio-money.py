#!/usr/bin/env python3
"""Add "Money" by Dah Boy to the city radio set.

Outputs in public/audio/radio/:
  song-money.mp3   full uploaded song, transcoded to 128k MP3, cover
                   art stripped, title/artist metadata set, and
                   loudnorm-mastered like the other radio songs.
  intro-money.mp3  Tobi and Kemi discuss work, ambition, providing for family,
                   and chasing a better life before naming the song and artist.
  back-money.mp3   Tobi and Kemi back-announce the song, reflect on
                   its message, and point listeners to what is next.

Presenter voices and production match generate-radio-pass-it-round.py:
Tobi and Kemi speak clear standard English over a low composed bed.

Usage: python3 scripts/generate-radio-money.py [source.mp3]
The source defaults to ~/workspace/user/files/Money.mp3.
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

TMP = "/tmp/city-radio-money"
os.makedirs(TMP, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
v5.TMP = TMP
v3.TMP = TMP

TITLE = "Money"
ARTIST = "Dah Boy"
DEFAULT_SOURCE = os.path.join(ROOT, "..", "user", "files", "Money.mp3")

TOBI = v5.TOBI
KEMI = v5.KEMI

SCENES = [
    dict(
        name="intro-money",
        style="afro", bpm=112, root=53, motif=[65, 69, 72, 69],
        intro=1.2, head_vol=0.36, bed_vol=0.055,
        lines=[
            ("Tobi", TOBI, 0.00,
             "Kemi, everybody wants money, but the real story is "
             "what we are willing to build, learn, and sacrifice "
             "before it comes."),
            ("Kemi", KEMI, 0.22,
             "Exactly. For many people, it is about providing for "
             "family, opening doors, and turning a small beginning "
             "into a better life."),
            ("Tobi", TOBI, 0.22,
             "So for everyone working, trading, studying, and "
             "chasing a breakthrough today, turn this one up. "
             "Here is Money, by Dah Boy."),
        ],
    ),
    dict(
        name="back-money",
        style="afro", bpm=112, root=55, motif=[67, 72, 76, 72],
        intro=1.2, head_vol=0.36, bed_vol=0.055,
        lines=[
            ("Kemi", KEMI, 0.00,
             "That was Money, by Dah Boy. It has that hungry, "
             "focused energy, but it also reminds us why we are "
             "chasing success in the first place."),
            ("Tobi", TOBI, 0.22,
             "Yes, Kemi. Money is sweet, but purpose keeps us "
             "grounded: family, freedom, good work, and a future "
             "we can be proud of."),
            ("Kemi", KEMI, 0.22,
             "Beautifully said. Stay locked in, because more music, "
             "conversation, and good company are coming up next on "
             "Area FM."),
        ],
    ),
]


def make_song(source):
    """Full song at 128k, cover art stripped, house loudnorm master."""
    if not os.path.isfile(source):
        raise SystemExit(f"source song not found: {source}")
    out = os.path.join(OUT, "song-money.mp3")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", source,
         "-map", "0:a:0", "-vn", "-map_metadata", "-1",
         "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100",
         "-codec:a", "libmp3lame", "-b:a", "128k", "-ac", "2",
         "-metadata", f"title={TITLE}",
         "-metadata", f"artist={ARTIST}",
         "-id3v2_version", "3", out], check=True)
    print(f"song-money.mp3 total={v3.duration(out):.2f}s "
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
