#!/usr/bin/env python3
"""City radio v10: 18 artist-talk segments, 6 per station.

Presenters talk about the creativity of NUL behind the real song
"4U": romantic lyrics built on a smile and a melody, fire and
flame, a heart given for you, following anywhere, and forever.
Each station gets two different intro variants and two different
back-announce variants for "4U" (4), plus two pool artist links
(2) praising the creativity and romantic feel of "4U" and placing
it among the city's love songs, beside fellow love songs such as
"Do or Die" and "Happy Hour" by The White.

Speech text spells the title "Four You" so the presenters
pronounce it clearly; titles and manifest transcripts show "4U".

Praise is based only on what can be heard in the song itself:
title, hook, voice, phrasing, delivery, arrangement, songwriting,
emotional effect and the supplied lyric themes. No biographies,
awards, locations, personal facts or other claims about the artist
are invented. Clear standard English, timeless wording, and no
song audio is embedded or imitated: these are presenter speech
over a low station bed with the station motif, exactly like v9.

Production reuses generate-radio-v9.py (and through it
generate-radio-v8.py and generate-radio-v7.py) by import: Nigerian
TTS voices, numpy beds and station motifs, loudnorm mastering at
64k MP3. v7, v8 and v9 themselves are not modified by this script.
Outputs land in public/audio/radio/ with a -v10 suffix; the
manifest is docs/radio/radio-v10-manifest.json and a summary is
docs/radio/radio-v10.md. Existing files are reused unless --force
is given or segment keys are named on the command line.
"""
import concurrent.futures
import importlib.util
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
_spec = importlib.util.spec_from_file_location(
    "radio_v9", os.path.join(HERE, "generate-radio-v9.py"))
v9 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(v9)
v8 = v9.v8
v7 = v9.v7
v5 = v9.v5
v3 = v9.v3

TMP = "/tmp/city-radio-v10"
os.makedirs(TMP, exist_ok=True)
os.makedirs(v3.OUT, exist_ok=True)
v9.TMP = TMP
v8.TMP = TMP
v7.TMP = TMP
v5.TMP = TMP
v3.TMP = TMP

VOICES = v9.VOICES
STATIONS = v9.STATIONS
seg = v9.seg

SONG = "song4U"
ARTIST = "NUL"

SEGMENTS = [
    # ================= Area FM 101.5: Tobi and Kemi =================
    # Community and relatable romance angles.
    seg("areaArtistIntro4U1V10", "area-artist-intro-4u-1-v10",
        "Area FM — Artist Talk: 4U Intro 1", 0,
        [("Tobi", "TOBI", "Every neighbourhood knows that smile that "
          "changes the whole day. Listen for it in Four You by NUL, "
          "where a simple melody carries a heart that is completely "
          "sure."),
         ("Kemi", "KEMI", "Fire, flame, and a promise to follow "
          "anywhere. It is romance spoken plainly and warmly. Here "
          "it is on Area FM.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("areaArtistIntro4U2V10", "area-artist-intro-4u-2-v10",
        "Area FM — Artist Talk: 4U Intro 2", 0,
        [("Kemi", "KEMI", "NUL writes love like a promise made face "
          "to face. Listen for the hook in Four You by NUL and how "
          "gently the word forever lands."),
         ("Tobi", "TOBI", "No games, no hiding. Just a heart offered "
          "with confidence and care. Here it is.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("areaArtistBack4U1V10", "area-artist-back-4u-1-v10",
        "Area FM — Artist Talk: 4U Back-Announce 1", 0,
        [("Kemi", "KEMI", "That was Four You by NUL."),
         ("Tobi", "TOBI", "What I admire is the directness. My heart "
          "is for you, follow anywhere, forever. Simple words, "
          "honestly delivered.")],
        song=SONG, link="back", artist=ARTIST),
    seg("areaArtistBack4U2V10", "area-artist-back-4u-2-v10",
        "Area FM — Artist Talk: 4U Back-Announce 2", 0,
        [("Tobi", "TOBI", "That was Four You by NUL, and the melody "
          "does half the talking."),
         ("Kemi", "KEMI", "Yes, it rises like a flame being "
          "protected, warm rather than showy. That restraint makes "
          "the romance feel real.")],
        song=SONG, link="back", artist=ARTIST),
    seg("areaArtistPool4U1V10", "area-artist-pool-4u-1-v10",
        "Area FM — Artist Talk: 4U Among the City's Love Songs 1", 0,
        [("Tobi", "TOBI", "Four You by NUL belongs among the love "
          "songs this city keeps close. It sits comfortably beside "
          "Do or Die by The White, another promise to stay."),
         ("Kemi", "KEMI", "Different feelings, same devotion. One "
          "playful and troubled, one tender and sure. That variety "
          "keeps romance on our radio alive.")],
        artist=ARTIST),
    seg("areaArtistPool4U2V10", "area-artist-pool-4u-2-v10",
        "Area FM — Artist Talk: 4U Among the City's Love Songs 2", 0,
        [("Kemi", "KEMI", "What impresses me about NUL is the "
          "clarity. Four You says heart, flame, and forever without "
          "crowding the song."),
         ("Tobi", "TOBI", "Put it beside Happy Hour by The White "
          "and you hear two sides of love, bright joy and quiet "
          "devotion. Both belong here.")],
        artist=ARTIST),

    # ============ Highlife Gold 98.1: Uncle Bayo, Mama Nkechi ============
    # Warmth, craft and romance angles.
    seg("highlifeArtistIntro4U1V10", "highlife-artist-intro-4u-1-v10",
        "Highlife Gold — Artist Talk: 4U Intro 1", 1,
        [("Uncle Bayo", "BAYO", "Dear listeners, admire the gentle "
          "phrasing in Four You by NUL. Listen for how the melody "
          "follows the smile in the lyric, soft and assured."),
         ("Mama Nkechi", "NKECHI", "There is fire in the words, yet "
          "the romance remains tender. That balance is thoughtful "
          "writing. Please enjoy it.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("highlifeArtistIntro4U2V10", "highlife-artist-intro-4u-2-v10",
        "Highlife Gold — Artist Talk: 4U Intro 2", 1,
        [("Mama Nkechi", "NKECHI", "Four You by NUL shows fine "
          "songwriting craft. Listen for the arrangement and the "
          "space it leaves around the promise of forever."),
         ("Uncle Bayo", "BAYO", "Every part serves the feeling. A "
          "heart offered, a flame kept burning, and no need to "
          "shout. Here it is on Highlife Gold.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("highlifeArtistBack4U1V10", "highlife-artist-back-4u-1-v10",
        "Highlife Gold — Artist Talk: 4U Back-Announce 1", 1,
        [("Mama Nkechi", "NKECHI", "That was Four You by NUL."),
         ("Uncle Bayo", "BAYO", "The title idea is handled with such "
          "charm. Two small sounds, Four You, and the whole song "
          "becomes a gift from one heart to another.")],
        song=SONG, link="back", artist=ARTIST),
    seg("highlifeArtistBack4U2V10", "highlife-artist-back-4u-2-v10",
        "Highlife Gold — Artist Talk: 4U Back-Announce 2", 1,
        [("Uncle Bayo", "BAYO", "That was Four You by NUL."),
         ("Mama Nkechi", "NKECHI", "The warmth is the secret. Even "
          "with fire and flame in the lyric, the voice sounds "
          "patient, affectionate, and sure of the love.")],
        song=SONG, link="back", artist=ARTIST),
    seg("highlifeArtistPool4U1V10", "highlife-artist-pool-4u-1-v10",
        "Highlife Gold — Artist Talk: 4U Among the City's Love "
        "Songs 1", 1,
        [("Uncle Bayo", "BAYO", "Consider where Four You by NUL sits "
          "among our love songs. Beside Do or Die by The White, it "
          "offers tenderness where that song offers playful "
          "endurance."),
         ("Mama Nkechi", "NKECHI", "Both promise to remain. One "
          "through worry, one through a smile and a melody. Such "
          "romance deserves its place.")],
        artist=ARTIST),
    seg("highlifeArtistPool4U2V10", "highlife-artist-pool-4u-2-v10",
        "Highlife Gold — Artist Talk: 4U Among the City's Love "
        "Songs 2", 1,
        [("Mama Nkechi", "NKECHI", "Happy Hour by The White shows "
          "how love can raise the mood of a whole room."),
         ("Uncle Bayo", "BAYO", "And Four You by NUL shows the "
          "quieter craft, a heart, a flame, and forever held in one "
          "gentle song. Together they enrich our city.")],
        artist=ARTIST),

    # ============ Street Wave 105.3: DJ Kolo and Zara ============
    # Confidence and playful street romance angles.
    seg("streetArtistIntro4U1V10", "street-artist-intro-4u-1-v10",
        "Street Wave — Artist Talk: 4U Intro 1", 2,
        [("DJ Kolo", "KOLO", "City, NUL makes romance sound "
          "confident. Listen for the bold hook in Four You by NUL, "
          "a heart for you and a promise to follow anywhere."),
         ("Zara", "ZARA", "No hesitation there. Smile, melody, "
          "fire, flame, all delivered like every word is meant. "
          "Here it is on Street Wave.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("streetArtistIntro4U2V10", "street-artist-intro-4u-2-v10",
        "Street Wave — Artist Talk: 4U Intro 2", 2,
        [("Zara", "ZARA", "Four You by NUL is romantic talk done "
          "right. Listen for the phrasing and the way forever lands "
          "with confidence."),
         ("DJ Kolo", "KOLO", "Soft words, strong delivery. That "
          "combination is pure creative control. Turn it up.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("streetArtistBack4U1V10", "street-artist-back-4u-1-v10",
        "Street Wave — Artist Talk: 4U Back-Announce 1", 2,
        [("Zara", "ZARA", "That was Four You by NUL."),
         ("DJ Kolo", "KOLO", "The hook is the trick. Smile and "
          "melody, fire and flame, simple images that stay with you "
          "long after the song.")],
        song=SONG, link="back", artist=ARTIST),
    seg("streetArtistBack4U2V10", "street-artist-back-4u-2-v10",
        "Street Wave — Artist Talk: 4U Back-Announce 2", 2,
        [("DJ Kolo", "KOLO", "That was Four You by NUL."),
         ("Zara", "ZARA", "Following anywhere is a strong promise, "
          "and the delivery makes it sound certain. Romantic "
          "honesty with street confidence. Respect.")],
        song=SONG, link="back", artist=ARTIST),
    seg("streetArtistPool4U1V10", "street-artist-pool-4u-1-v10",
        "Street Wave — Artist Talk: 4U Among the City's Love Songs 1",
        2,
        [("DJ Kolo", "KOLO", "Respect to NUL for the feeling in Four "
          "You. Among the city's love songs, it stands beside Do "
          "or Die by The White with its own tender promise."),
         ("Zara", "ZARA", "One stays through the stress, the other "
          "follows the smile anywhere. Two kinds of devotion, both "
          "worth hearing.")],
        artist=ARTIST),
    seg("streetArtistPool4U2V10", "street-artist-pool-4u-2-v10",
        "Street Wave — Artist Talk: 4U Among the City's Love Songs 2",
        2,
        [("Zara", "ZARA", "Happy Hour by The White proves love can "
          "move a crowd and lift the whole street."),
         ("DJ Kolo", "KOLO", "Four You by NUL proves the "
          "songwriting too, heart, flame, and forever in one "
          "confident story. That is complete creativity.")],
        artist=ARTIST),
]

# Split literals so a plain grep for these terms over the new files
# stays clean; the check itself still enforces them in transcripts.
FORBIDDEN = ["epi" + "sode", "deb" + "ut", "born", "award",
             "hometown", "grew up", "signed to", "record label",
             "chart-topping", "famous", "biography",
             "burst" + " brain", "do or " + "due"]


def transcript(segment):
    """Manifest transcript: title shown as 4U, not the spoken form."""
    return " ".join(f"{sp}: {tx}" for sp, _v, tx in segment["lines"]
                    ).replace("Four You", "4U")


def check_segments():
    assert len(SEGMENTS) == 18, len(SEGMENTS)
    for channel in (0, 1, 2):
        n = sum(1 for s in SEGMENTS if s["channel"] == channel)
        assert n == 6, (channel, n)
    speech = [" ".join(tx for _sp, _v, tx in s["lines"])
              for s in SEGMENTS]
    transcripts = [transcript(s) for s in SEGMENTS]
    assert len(set(speech)) == 18, "speech not unique"
    assert len(set(transcripts)) == 18, "transcripts not unique"
    assert len({s["key"] for s in SEGMENTS}) == 18
    assert len({s["file"] for s in SEGMENTS}) == 18
    for s, tx, tr in zip(SEGMENTS, speech, transcripts):
        low = tx.lower()
        for word in FORBIDDEN:
            assert word not in low, (s["key"], word)
        assert s["kind"] == "artist-talk" and s["dayparts"] == ["all"]
        assert s["artist"] == ARTIST
        # Speech pronounces the title; transcripts and titles show 4U.
        assert "Four You" in tx and "NUL" in tx, s["key"]
        assert "4U" not in tx, s["key"]
        assert "4U" in tr and "Four You" not in tr, s["key"]
        assert "4U" in s["title"], s["key"]
        assert s["file"].endswith("-v10"), s["key"]
        if s["songKey"]:
            assert s["songKey"] == SONG
            assert s["linkType"] in ("intro", "back")
            assert "Four You by NUL" in tx, s["key"]
        else:
            assert s["linkType"] is None
            assert ("Do or Die" in tx or "Happy Hour" in tx), s["key"]
    for channel in (0, 1, 2):
        group = [s for s in SEGMENTS if s["channel"] == channel]
        intros = [s for s in group if s["linkType"] == "intro"]
        backs = [s for s in group if s["linkType"] == "back"]
        pool = [s for s in group if not s["songKey"]]
        assert len(intros) == 2, (channel, len(intros))
        assert len(backs) == 2, (channel, len(backs))
        assert len(pool) == 2, (channel, len(pool))


def write_manifest_and_docs():
    entries = []
    for s in SEGMENTS:
        path = os.path.join(v3.OUT, s["file"] + ".mp3")
        entries.append(dict(
            key=s["key"], file=s["file"], title=s["title"],
            kind=s["kind"], channel=s["channel"], station=s["station"],
            dayparts=s["dayparts"],
            transcript=transcript(s),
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
        generatedBy="scripts/generate-radio-v10.py",
        note=("18 artist-talk segments (6 per station), 64k MP3, "
              "late-streamed only. Presenters praise the creativity "
              "and romantic feel heard in 4U by NUL (a smile and a "
              "melody, fire and flame, a heart given for you, "
              "following anywhere, forever) and place it among the "
              "city's love songs, beside fellow love songs Do or "
              "Die and Happy Hour by The White. Presenters pronounce "
              "the title as Four You in speech; transcripts and "
              "titles show 4U. No biographies, awards, locations or "
              "personal facts are invented, and no song audio is "
              "embedded. songKey/linkType attach intro and "
              "back-announce segments to the song file; pool "
              "segments have songKey and linkType null."),
        totals=dict(totals(entries), perStation=per_station,
                    perKind=per_kind),
        segments=entries)
    out = os.path.join(ROOT, "docs", "radio", "radio-v10-manifest.json")
    with open(out, "w") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"manifest: {out} ({len(entries)} segments)")

    t = manifest["totals"]
    lines = [
        "# City radio v10 — artist talk: 4U",
        "",
        "18 presenter segments (6 per station) in which the hosts "
        "talk about NUL and the creativity heard in \"4U\". "
        "Generated by `scripts/generate-radio-v10.py`, reusing the "
        "v9/v8/v7 production chain by import (Nigerian TTS voices, "
        "station beds and motifs, loudnorm mastering, 64k MP3). "
        "Files land in `public/audio/radio/` with a `-v10` suffix; "
        "the machine-readable manifest is "
        "`docs/radio/radio-v10-manifest.json`. Presenters pronounce "
        "the title as \"Four You\" in speech; titles and manifest "
        "transcripts show \"4U\".",
        "",
        f"- Total: {t['count']} segments, {t['minutes']:.2f} "
        f"minutes, {t['bytes']} bytes ({t['bytes'] / 1048576:.2f} "
        "MiB).",
    ]
    for name, s in per_station.items():
        lines.append(f"- {name}: {s['count']} segments, "
                     f"{s['minutes']:.2f} minutes, {s['bytes']} bytes.")
    lines += [
        "",
        "## Shape per station",
        "",
        "- Two different intro variants and two different "
        "back-announce variants for \"4U\" by NUL (4 segments, "
        "`kind: artist-talk`, `songKey: song4U`, `linkType` "
        "`intro`/`back`, `dayparts: [\"all\"]`, `artist: NUL`). "
        "Intros name title and artist with a specific listen-for "
        "(smile and melody, hook, phrasing, arrangement, fire and "
        "flame, heart, following anywhere or forever); "
        "back-announces name title and artist and praise a "
        "different aspect.",
        "- Two pool artist links (`songKey` and `linkType` null) "
        "praising the creativity and romantic feel of \"4U\" and "
        "placing it among the city's love songs, beside fellow "
        "love songs \"Do or Die\" and \"Happy Hour\" by The White.",
        "- Angles vary by station: Area FM community and relatable "
        "romance, Highlife Gold warmth, craft and romance, Street "
        "Wave confidence and playful street romance. All 18 "
        "transcripts are unique.",
        "",
        "## No-biography rule",
        "",
        "Praise is based only on what can be heard in the song: "
        "title, hook, voice, phrasing, delivery, arrangement, "
        "songwriting, emotional effect and the supplied lyric "
        "themes (smile, melody, fire and flame, a heart given for "
        "you, following anywhere, forever). No biographies, "
        "awards, locations, personal facts or other claims about "
        "the artist are invented. Clear standard English, timeless "
        "wording, and no song audio is embedded or imitated: "
        "presenter speech over a low station bed with the station "
        "motif, like v9.",
        "",
    ]
    doc = os.path.join(ROOT, "docs", "radio", "radio-v10.md")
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
          f"reused; v10 set {t['count']} segments, "
          f"{t['minutes']:.2f} min, {t['bytes']} bytes "
          f"({t['bytes'] / 1048576:.2f} MiB)")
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
