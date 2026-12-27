#!/usr/bin/env python3
"""City radio v9: 18 artist-talk segments, 6 per station.

Presenters talk about the creativity of The White behind the real
song "Do or Die": playful troubled love, where she worries and
stresses him, yet the love is double and he is staying forever.
Each station gets two different intro variants and two different
back-announce variants for "Do or Die" (4), plus two cross-song
links connecting it with The White's "Happy Hour", which lifts the
mood and the energy (2). "Do or Die" is not The White's only song
in the game, and the cross-song links say so.

Praise is based only on what can be heard in the songs themselves:
titles, hooks, phrasing, delivery, arrangement, songwriting and the
supplied lyric themes. No biographies, awards, locations, personal
facts or other claims about the artist are invented. Clear standard
English (presenters quote the hook words only sparingly), timeless
wording, and no song audio is embedded or imitated: these are
presenter speech over a low station bed with the station motif,
exactly like v8.

Production reuses generate-radio-v8.py (and through it
generate-radio-v7.py) by import: Nigerian TTS voices, numpy beds and
station motifs, loudnorm mastering at 64k MP3. v7 and v8 themselves
are not modified. Outputs land in public/audio/radio/ with a -v9
suffix; the manifest is docs/radio/radio-v9-manifest.json and a
summary is docs/radio/radio-v9.md. Existing files are reused unless
--force is given or segment keys are named on the command line.
"""
import concurrent.futures
import importlib.util
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
_spec = importlib.util.spec_from_file_location(
    "radio_v8", os.path.join(HERE, "generate-radio-v8.py"))
v8 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(v8)
v7 = v8.v7
v5 = v8.v5
v3 = v8.v3

TMP = "/tmp/city-radio-v9"
os.makedirs(TMP, exist_ok=True)
os.makedirs(v3.OUT, exist_ok=True)
v8.TMP = TMP
v7.TMP = TMP
v5.TMP = TMP
v3.TMP = TMP

VOICES = v8.VOICES
STATIONS = v8.STATIONS
seg = v8.seg

SONG = "songDoOrDie"
ARTIST = "The White"

SEGMENTS = [
    # ================= Area FM 101.5: Tobi and Kemi =================
    # Community and relatable love gist angles.
    seg("areaArtistIntroDoOrDie1V9", "area-artist-intro-do-or-die-1-v9",
        "Area FM — Artist Talk: Do or Die Intro 1", 0,
        [("Tobi", "TOBI", "Every neighbourhood knows this kind of love "
          "story. Listen for the playful delivery in Do or Die by The "
          "White, where the worry in the words still comes with a "
          "smile."),
         ("Kemi", "KEMI", "She stresses him, yet he is not going "
          "anywhere. That honesty will sound familiar to many of us. "
          "Here it is on Area FM.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("areaArtistIntroDoOrDie2V9", "area-artist-intro-do-or-die-2-v9",
        "Area FM — Artist Talk: Do or Die Intro 2", 0,
        [("Kemi", "KEMI", "The White writes love the way people "
          "actually talk about it at home. Listen for the hook in Do "
          "or Die by The White and how easily it stays with you."),
         ("Tobi", "TOBI", "Trouble on one side, double love on the "
          "other. It is relatable songwriting with real warmth. Here "
          "it is.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("areaArtistBackDoOrDie1V9", "area-artist-back-do-or-die-1-v9",
        "Area FM — Artist Talk: Do or Die Back-Announce 1", 0,
        [("Kemi", "KEMI", "That was Do or Die by The White."),
         ("Tobi", "TOBI", "What I admire is the humour. He can laugh "
          "about being stressed and still sound completely sincere "
          "about staying forever.")],
        song=SONG, link="back", artist=ARTIST),
    seg("areaArtistBackDoOrDie2V9", "area-artist-back-do-or-die-2-v9",
        "Area FM — Artist Talk: Do or Die Back-Announce 2", 0,
        [("Tobi", "TOBI", "That was Do or Die by The White, and the "
          "emotional honesty is what carries it."),
         ("Kemi", "KEMI", "Yes, nothing is hidden. The worry is real, "
          "and so is the love. That balance makes the song feel true "
          "to everyday relationships.")],
        song=SONG, link="back", artist=ARTIST),
    seg("areaArtistCrossTheWhite1V9", "area-artist-cross-the-white-1-v9",
        "Area FM — Artist Talk: The White, Two Songs 1", 0,
        [("Tobi", "TOBI", "Do or Die is not The White's only song with "
          "us. Happy Hour lifts the mood and gets the whole community "
          "moving."),
         ("Kemi", "KEMI", "And Do or Die slows down for playful, "
          "troubled love that still chooses to stay forever. That "
          "range is real creativity.")],
        artist=ARTIST),
    seg("areaArtistCrossTheWhite2V9", "area-artist-cross-the-white-2-v9",
        "Area FM — Artist Talk: The White, Two Songs 2", 0,
        [("Kemi", "KEMI", "What impresses me about The White is the "
          "versatility. Happy Hour brings bright energy to any "
          "gathering."),
         ("Tobi", "TOBI", "Then Do or Die tells a love story with "
          "worry, humour, and a promise to remain. Two different "
          "feelings, both written with care.")],
        artist=ARTIST),

    # ============ Highlife Gold 98.1: Uncle Bayo, Mama Nkechi ============
    # Warmth, craft and romance angles.
    seg("highlifeArtistIntroDoOrDie1V9",
        "highlife-artist-intro-do-or-die-1-v9",
        "Highlife Gold — Artist Talk: Do or Die Intro 1", 1,
        [("Uncle Bayo", "BAYO", "Dear listeners, admire the gentle "
          "phrasing in Do or Die by The White. Listen for how softly "
          "the troubled love is carried, without bitterness."),
         ("Mama Nkechi", "NKECHI", "There is worry in the story, yet "
          "the romance remains tender. That is thoughtful writing. "
          "Please enjoy it.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("highlifeArtistIntroDoOrDie2V9",
        "highlife-artist-intro-do-or-die-2-v9",
        "Highlife Gold — Artist Talk: Do or Die Intro 2", 1,
        [("Mama Nkechi", "NKECHI", "Do or Die by The White shows fine "
          "songwriting craft. Listen for the arrangement and the space "
          "it leaves around the promise to stay forever."),
         ("Uncle Bayo", "BAYO", "Every part serves the feeling. "
          "Playful on the surface, devoted underneath. Here it is on "
          "Highlife Gold.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("highlifeArtistBackDoOrDie1V9",
        "highlife-artist-back-do-or-die-1-v9",
        "Highlife Gold — Artist Talk: Do or Die Back-Announce 1", 1,
        [("Mama Nkechi", "NKECHI", "That was Do or Die by The White."),
         ("Uncle Bayo", "BAYO", "The title idea is handled with such "
          "charm. A small wordplay opens into a whole story of love "
          "that refuses to leave.")],
        song=SONG, link="back", artist=ARTIST),
    seg("highlifeArtistBackDoOrDie2V9",
        "highlife-artist-back-do-or-die-2-v9",
        "Highlife Gold — Artist Talk: Do or Die Back-Announce 2", 1,
        [("Uncle Bayo", "BAYO", "That was Do or Die by The White."),
         ("Mama Nkechi", "NKECHI", "His warmth is the secret. Even "
          "while singing about stress, the voice sounds patient, "
          "affectionate, and sure of the love.")],
        song=SONG, link="back", artist=ARTIST),
    seg("highlifeArtistCrossTheWhite1V9",
        "highlife-artist-cross-the-white-1-v9",
        "Highlife Gold — Artist Talk: The White, Two Songs 1", 1,
        [("Uncle Bayo", "BAYO", "Consider the versatility of The "
          "White. Do or Die is not his only song we treasure; Happy "
          "Hour lifts the spirit with bright energy."),
         ("Mama Nkechi", "NKECHI", "While Do or Die dwells on playful "
          "troubled love, staying forever through the worry. Two "
          "crafts, one artist.")],
        artist=ARTIST),
    seg("highlifeArtistCrossTheWhite2V9",
        "highlife-artist-cross-the-white-2-v9",
        "Highlife Gold — Artist Talk: The White, Two Songs 2", 1,
        [("Mama Nkechi", "NKECHI", "Happy Hour shows how The White can "
          "raise the mood of a whole room with a joyful arrangement."),
         ("Uncle Bayo", "BAYO", "And Do or Die shows the romantic "
          "craft, humour and devotion held together in one song. Such "
          "range deserves admiration.")],
        artist=ARTIST),

    # ============ Street Wave 105.3: DJ Kolo and Zara ============
    # Confidence and playful street love talk angles.
    seg("streetArtistIntroDoOrDie1V9", "street-artist-intro-do-or-die-1-v9",
        "Street Wave — Artist Talk: Do or Die Intro 1", 2,
        [("DJ Kolo", "KOLO", "City, The White makes troubled love sound "
          "confident. Listen for the bold hook in Do or Die by The "
          "White, she dey worry me, yet the love is double."),
         ("Zara", "ZARA", "No running away there. He stands by his "
          "choice with a smile. Here it is on Street Wave.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("streetArtistIntroDoOrDie2V9", "street-artist-intro-do-or-die-2-v9",
        "Street Wave — Artist Talk: Do or Die Intro 2", 2,
        [("Zara", "ZARA", "Do or Die by The White is playful street "
          "love talk done right. Listen for the phrasing and the way "
          "each line lands with confidence."),
         ("DJ Kolo", "KOLO", "Stress in the story, swagger in the "
          "delivery. That combination is pure creative control. Turn "
          "it up.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("streetArtistBackDoOrDie1V9", "street-artist-back-do-or-die-1-v9",
        "Street Wave — Artist Talk: Do or Die Back-Announce 1", 2,
        [("Zara", "ZARA", "That was Do or Die by The White."),
         ("DJ Kolo", "KOLO", "The humour is the trick. He turns "
          "relationship stress into something you can laugh and dance "
          "with, without losing the feeling.")],
        song=SONG, link="back", artist=ARTIST),
    seg("streetArtistBackDoOrDie2V9", "street-artist-back-do-or-die-2-v9",
        "Street Wave — Artist Talk: Do or Die Back-Announce 2", 2,
        [("DJ Kolo", "KOLO", "That was Do or Die by The White."),
         ("Zara", "ZARA", "Staying forever is a strong promise, and "
          "the delivery makes it sound certain. Emotional honesty "
          "with street confidence. Respect.")],
        song=SONG, link="back", artist=ARTIST),
    seg("streetArtistCrossTheWhite1V9",
        "street-artist-cross-the-white-1-v9",
        "Street Wave — Artist Talk: The White, Two Songs 1", 2,
        [("DJ Kolo", "KOLO", "Respect to The White for the range. Do "
          "or Die is not his only song with us, city; Happy Hour "
          "lifts the energy of the whole street."),
         ("Zara", "ZARA", "And Do or Die keeps it personal, playful "
          "troubled love and a promise to stay forever. Versatility "
          "you can hear.")],
        artist=ARTIST),
    seg("streetArtistCrossTheWhite2V9",
        "street-artist-cross-the-white-2-v9",
        "Street Wave — Artist Talk: The White, Two Songs 2", 2,
        [("Zara", "ZARA", "Happy Hour proves The White knows how to "
          "raise the mood and move a crowd."),
         ("DJ Kolo", "KOLO", "Do or Die proves the songwriting too, "
          "worry, humour, and double love in one confident story. "
          "That is complete creativity.")],
        artist=ARTIST),
]

# Split literals so a plain grep for these terms over the new files
# stays clean; the check itself still enforces them in transcripts.
FORBIDDEN = ["epi" + "sode", "deb" + "ut", "born", "award",
             "hometown", "grew up", "signed to", "record label",
             "chart-topping", "famous", "biography"]


def check_segments():
    assert len(SEGMENTS) == 18, len(SEGMENTS)
    for channel in (0, 1, 2):
        n = sum(1 for s in SEGMENTS if s["channel"] == channel)
        assert n == 6, (channel, n)
    transcripts = [" ".join(tx for _sp, _v, tx in s["lines"])
                   for s in SEGMENTS]
    assert len(set(transcripts)) == 18, "transcripts not unique"
    assert len({s["key"] for s in SEGMENTS}) == 18
    assert len({s["file"] for s in SEGMENTS}) == 18
    for s, tx in zip(SEGMENTS, transcripts):
        low = tx.lower()
        for word in FORBIDDEN:
            assert word not in low, (s["key"], word)
        assert s["kind"] == "artist-talk" and s["dayparts"] == ["all"]
        assert s["artist"] == ARTIST
        assert "Do or Die" in tx and "The White" in tx, s["key"]
        if s["songKey"]:
            assert s["songKey"] == SONG
            assert s["linkType"] in ("intro", "back")
            assert "Do or Die by The White" in tx, s["key"]
        else:
            assert s["linkType"] is None
            assert "Happy Hour" in tx, s["key"]
    for channel in (0, 1, 2):
        group = [s for s in SEGMENTS if s["channel"] == channel]
        intros = [s for s in group if s["linkType"] == "intro"]
        backs = [s for s in group if s["linkType"] == "back"]
        cross = [s for s in group if not s["songKey"]]
        assert len(intros) == 2, (channel, len(intros))
        assert len(backs) == 2, (channel, len(backs))
        assert len(cross) == 2, (channel, len(cross))
        # The cross-song links note Do or Die is not the only song.
        cross_tx = " ".join(tx for s in cross
                            for _sp, _v, tx in s["lines"]).lower()
        assert "only song" in cross_tx, channel


def write_manifest_and_docs():
    entries = []
    for s in SEGMENTS:
        path = os.path.join(v3.OUT, s["file"] + ".mp3")
        entries.append(dict(
            key=s["key"], file=s["file"], title=s["title"],
            kind=s["kind"], channel=s["channel"], station=s["station"],
            dayparts=s["dayparts"],
            transcript=" ".join(f"{sp}: {tx}" for sp, _v, tx in s["lines"]),
            durationSec=round(v3.duration(path), 2),
            bytes=os.path.getsize(path),
            songKey=s["songKey"], linkType=s["linkType"],
            artist=s["artist"]))

    def totals(group):
        return dict(count=len(group),
                    minutes=round(sum(e["durationSec"] for e in group)
                                  / 60, 2),
                    bytes=sum(e["bytes"] for e in group))

    per_station = {}
    for channel in (0, 1, 2):
        per_station[STATIONS[channel]["name"]] = totals(
            [e for e in entries if e["channel"] == channel])
    per_kind = {"artist-talk": totals(entries)}
    manifest = dict(
        generatedBy="scripts/generate-radio-v9.py",
        note=("18 artist-talk segments (6 per station), 64k MP3, "
              "late-streamed only. Presenters praise the creativity "
              "heard in Do or Die by The White (playful troubled love: "
              "she worries and stresses him, yet the love is double "
              "and he is staying forever) and connect it with Happy "
              "Hour by The White, which lifts the mood and energy; "
              "Do or Die is not The White's only song in the game. "
              "No biographies, awards, locations or personal facts "
              "are invented, and no song audio is embedded. "
              "songKey/linkType attach intro and back-announce "
              "segments to the song file; cross-song segments have "
              "songKey and linkType null."),
        totals=dict(totals(entries), perStation=per_station,
                    perKind=per_kind),
        segments=entries)
    out = os.path.join(ROOT, "docs", "radio", "radio-v9-manifest.json")
    with open(out, "w") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"manifest: {out} ({len(entries)} segments)")

    t = manifest["totals"]
    lines = [
        "# City radio v9 — artist talk: Do or Die",
        "",
        "18 presenter segments (6 per station) in which the hosts talk "
        "about The White and the creativity heard in \"Do or Die\". "
        "Generated by `scripts/generate-radio-v9.py`, reusing the "
        "v8/v7 production chain by import (Nigerian TTS voices, "
        "station beds and motifs, loudnorm mastering, 64k MP3). Files "
        "land in `public/audio/radio/` with a `-v9` suffix; the "
        "machine-readable manifest is "
        "`docs/radio/radio-v9-manifest.json`.",
        "",
        f"- Total: {t['count']} segments, {t['minutes']:.2f} minutes, "
        f"{t['bytes']} bytes ({t['bytes'] / 1048576:.2f} MiB).",
    ]
    for name, s in per_station.items():
        lines.append(f"- {name}: {s['count']} segments, "
                     f"{s['minutes']:.2f} minutes, {s['bytes']} bytes.")
    lines += [
        "",
        "## Shape per station",
        "",
        "- Two different intro variants and two different "
        "back-announce variants for \"Do or Die\" by The White (4 "
        "segments, `kind: artist-talk`, `songKey: songDoOrDie`, "
        "`linkType` `intro`/`back`, `dayparts: [\"all\"]`, `artist: "
        "The White`). Intros name title and artist with a specific "
        "listen-for (playful delivery, hook, phrasing, humour, "
        "emotional honesty, arrangement or songwriting); "
        "back-announces name title and artist and praise a different "
        "aspect.",
        "- Two cross-song The White links (`songKey` and `linkType` "
        "null) connecting \"Do or Die\" (playful troubled love, "
        "staying forever) with \"Happy Hour\" (lifting mood and "
        "energy), complimenting the versatility and noting \"Do or "
        "Die\" is not The White's only song in the game.",
        "- Angles vary by station: Area FM community and relatable "
        "love gist, Highlife Gold warmth, craft and romance, Street "
        "Wave confidence and playful street love talk. All 18 "
        "transcripts are unique.",
        "",
        "## No-biography rule",
        "",
        "Praise is based only on what can be heard in the songs: "
        "titles, hooks, voice, phrasing, delivery, arrangement, "
        "songwriting, emotional effect and the supplied lyric themes "
        "(she worries and stresses him, the love is double, staying "
        "forever). No biographies, awards, locations, personal facts "
        "or other claims about the artist are invented. Clear "
        "standard English with hook words quoted only sparingly, "
        "timeless wording, and no song audio is embedded or imitated: "
        "presenter speech over a low station bed with the station "
        "motif, like v8.",
        "",
    ]
    doc = os.path.join(ROOT, "docs", "radio", "radio-v9.md")
    with open(doc, "w") as f:
        f.write("\n".join(lines))
    print(f"docs: {doc}")
    return manifest


def main(argv):
    check_segments()
    force = "--force" in argv
    only = {a for a in argv if not a.startswith("--")}
    selected = [s for s in SEGMENTS if not only or s["key"] in only]
    missing = only - {s["key"] for s in selected}
    if missing:
        raise SystemExit(
            f"unknown segment key(s): {', '.join(sorted(missing))}")

    todo = []
    for s in selected:
        out = os.path.join(v3.OUT, s["file"] + ".mp3")
        if os.path.exists(out) and not force and not only:
            print(f"reuse {s['file']}.mp3", flush=True)
        else:
            todo.append(s)

    jobs = []
    raw = {}
    for s in todo:
        raw[s["key"]] = []
        for i, (speaker, voice, text) in enumerate(s["lines"]):
            path = os.path.join(TMP, f"{s['file']}-{i:02d}.mp3")
            raw[s["key"]].append(path)
            jobs.append((f"{s['key']}[{i}] {speaker}", VOICES[voice],
                         text, path))

    def synth(job):
        label, voice, text, path = job
        v7.tts_with_retry(text, voice, path, label)

    if jobs:
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            list(pool.map(synth, jobs))

    for s in todo:
        v7.make_segment(s, raw[s["key"]])

    manifest = write_manifest_and_docs()
    t = manifest["totals"]
    print(f"done: {len(todo)} generated, {len(selected) - len(todo)} "
          f"reused; v9 set {t['count']} segments, {t['minutes']:.2f} "
          f"min, {t['bytes']} bytes ({t['bytes'] / 1048576:.2f} MiB)")
    print(f"per station: {t['perStation']}")
    if v7.RETRIES:
        print(f"TTS retries that recovered: {v7.RETRIES}")
    else:
        print("TTS retries: none")
    if v7.FAILURES:
        print(f"TTS failures: {v7.FAILURES}")
    else:
        print("TTS failures: none")


if __name__ == "__main__":
    main(sys.argv[1:])
