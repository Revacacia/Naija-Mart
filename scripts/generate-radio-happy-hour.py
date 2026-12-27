#!/usr/bin/env python3
"""Add "Happy Hour" by The White to the city radio set.

Outputs in public/audio/radio/:
  song-happy-hour.mp3   full uploaded song, transcoded to 128k MP3,
                        cover art stripped, title/artist metadata set,
                        and loudnorm-mastered like the other radio songs.
  intro-happy-hour.mp3  Tobi and Kemi discuss leaving stress behind,
                        peace of mind, friends, family, and dancing
                        before naming the song and artist.
  back-happy-hour.mp3   Tobi and Kemi back-announce the song, reflect
                        on its good-vibes message, and point listeners
                        to what is next.

Presenter voices and production match generate-radio-money.py:
Tobi and Kemi speak clear standard English over a low composed bed.

Usage: python3 scripts/generate-radio-happy-hour.py [source.mp3]
The source defaults to ~/workspace/user/files/happy_hour_afrobeats.mp3.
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

TMP = "/tmp/city-radio-happy-hour"
os.makedirs(TMP, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
v5.TMP = TMP
v3.TMP = TMP

TITLE = "Happy Hour"
ARTIST = "The White"
DEFAULT_SOURCE = os.path.join(ROOT, "..", "user", "files",
                              "happy_hour_afrobeats.mp3")

TOBI = v5.TOBI
KEMI = v5.KEMI

SCENES = [
    dict(
        name="intro-happy-hour",
        style="afro", bpm=114, root=53, motif=[65, 69, 72, 76],
        intro=1.2, head_vol=0.36, bed_vol=0.055,
        lines=[
            ("Tobi", TOBI, 0.00,
             "Kemi, some days you simply have to leave the stress "
             "for another day, put a smile on your face, and protect "
             "your peace of mind."),
            ("Kemi", KEMI, 0.22,
             "Exactly, Tobi. Friends, family, sunshine, and a song "
             "that makes everybody dance. That is the kind of happy "
             "hour I can support."),
            ("Tobi", TOBI, 0.22,
             "Then turn this one up wherever you are. Here is "
             "Happy Hour, by The White."),
        ],
    ),
    dict(
        name="back-happy-hour",
        style="afro", bpm=114, root=55, motif=[67, 72, 76, 79],
        intro=1.2, head_vol=0.36, bed_vol=0.055,
        lines=[
            ("Kemi", KEMI, 0.00,
             "That was Happy Hour, by The White. No worries, no "
             "stress, just good people, good music, and permission "
             "to enjoy the moment."),
            ("Tobi", TOBI, 0.22,
             "And I love that message, Kemi. Life can be serious, "
             "but dancing with the people you love is also important "
             "work."),
            ("Kemi", KEMI, 0.22,
             "Beautifully said. Stay with us, because more music, "
             "conversation, and good company are coming up next."),
        ],
    ),
]


def make_song(source):
    """Full song at 128k, cover art stripped, house loudnorm master."""
    if not os.path.isfile(source):
        raise SystemExit(f"source song not found: {source}")
    out = os.path.join(OUT, "song-happy-hour.mp3")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", source,
         "-map", "0:a:0", "-vn", "-map_metadata", "-1",
         "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100",
         "-codec:a", "libmp3lame", "-b:a", "128k", "-ac", "2",
         "-metadata", f"title={TITLE}",
         "-metadata", f"artist={ARTIST}",
         "-id3v2_version", "3", out], check=True)
    print(f"song-happy-hour.mp3 total={v3.duration(out):.2f}s "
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
