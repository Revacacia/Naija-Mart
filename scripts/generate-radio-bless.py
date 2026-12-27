#!/usr/bin/env python3
"""Add "Bless" by Dah Boy to the city radio set.

Outputs in public/audio/radio/:
  song-bless.mp3   full uploaded song, transcoded to 128k MP3, cover
                   art stripped, title/artist metadata set, and
                   loudnorm-mastered like the other radio songs.
  intro-bless.mp3  Tobi and Kemi discuss prayer, honest work, family,
                   grace, and hope before naming the song and artist.
  back-bless.mp3   Tobi and Kemi back-announce the song, reflect on
                   its message, and point listeners to what is next.

Presenter voices and production match generate-radio-pass-it-round.py:
Tobi and Kemi speak clear standard English over a low composed bed.

Usage: python3 scripts/generate-radio-bless.py [source.mp3]
The source defaults to ~/workspace/user/files/Bless.mp3.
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

TMP = "/tmp/city-radio-bless"
os.makedirs(TMP, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
v5.TMP = TMP
v3.TMP = TMP

TITLE = "Bless"
ARTIST = "Dah Boy"
DEFAULT_SOURCE = os.path.join(ROOT, "..", "user", "files", "Bless.mp3")

TOBI = v5.TOBI
KEMI = v5.KEMI

SCENES = [
    dict(
        name="intro-bless",
        style="afro", bpm=104, root=53, motif=[65, 69, 72, 69],
        intro=1.2, head_vol=0.36, bed_vol=0.055,
        lines=[
            ("Tobi", TOBI, 0.00,
             "Kemi, before the noise of the day begins, many of us "
             "start with a quiet prayer: bless the work of my hands, "
             "guide my steps, and open the right doors."),
            ("Kemi", KEMI, 0.22,
             "That prayer is at the centre of our next song. It "
             "speaks about grace, favour, family, honest effort, and "
             "believing that better days are coming."),
            ("Tobi", TOBI, 0.22,
             "So wherever you are working, studying, or building "
             "something from a small beginning, this one is for you. "
             "Here is Bless, by Dah Boy."),
        ],
    ),
    dict(
        name="back-bless",
        style="afro", bpm=104, root=55, motif=[67, 72, 76, 72],
        intro=1.2, head_vol=0.36, bed_vol=0.055,
        lines=[
            ("Kemi", KEMI, 0.00,
             "That was Bless, by Dah Boy. I love the hope in it: "
             "more life, more grace, good health for our families, "
             "and strength for everyone who keeps showing up."),
            ("Tobi", TOBI, 0.22,
             "And that line about small beginnings becoming bigger "
             "dreams will stay with me. May the work of our hands "
             "be blessed, and may our stories become testimonies."),
            ("Kemi", KEMI, 0.22,
             "Amen to that, Tobi. Stay with us, because more music, "
             "conversation, and good company are coming up next on "
             "Area FM."),
        ],
    ),
]


def make_song(source):
    """Full song at 128k, cover art stripped, house loudnorm master."""
    if not os.path.isfile(source):
        raise SystemExit(f"source song not found: {source}")
    out = os.path.join(OUT, "song-bless.mp3")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", source,
         "-map", "0:a:0", "-vn", "-map_metadata", "-1",
         "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100",
         "-codec:a", "libmp3lame", "-b:a", "128k", "-ac", "2",
         "-metadata", f"title={TITLE}",
         "-metadata", f"artist={ARTIST}",
         "-id3v2_version", "3", out], check=True)
    print(f"song-bless.mp3 total={v3.duration(out):.2f}s "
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
