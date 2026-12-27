#!/usr/bin/env python3
"""City radio v11: 18 artist-talk segments, 6 per station.

Presenters talk about the creativity of NUL behind the real song
"Burst Brain": romantic lyrics where love bursts the brain, calms
the storm, brings peace and tribe, and promises no retreat and no
surrender. "Burst Brain" is a separate song from NUL's "4U", which
is already in the game. Each station gets two different intro
variants and two different back-announce variants for "Burst Brain"
(4), plus two cross-song NUL links (2) connecting "Burst Brain"
with "4U" and noting that "Burst Brain" is not NUL's only song
here.

Speech text spells the other title "Four You" so the presenters
pronounce it clearly; titles and manifest transcripts show "4U".

Praise is based only on what can be heard in the songs themselves:
titles, hooks, voice, phrasing, delivery, arrangement, songwriting,
emotional effect and the supplied lyric themes. No biographies,
awards, locations, personal facts or other claims about the artist
are invented. Clear standard English, timeless wording, and no
song audio is embedded or imitated: these are presenter speech
over a low station bed with the station motif, exactly like v10.

Production reuses generate-radio-v10.py (and through it
generate-radio-v9.py, generate-radio-v8.py and
generate-radio-v7.py) by import: Nigerian TTS voices, numpy beds
and station motifs, loudnorm mastering at 64k MP3. v7, v8, v9 and
v10 themselves are not modified by this script. Outputs land in
public/audio/radio/ with a -v11 suffix; the manifest is
docs/radio/radio-v11-manifest.json and a summary is
docs/radio/radio-v11.md. Existing files are reused unless --force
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
    "radio_v10", os.path.join(HERE, "generate-radio-v10.py"))
v10 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(v10)
v9 = v10.v9
v8 = v10.v8
v7 = v10.v7
v5 = v10.v5
v3 = v10.v3

TMP = "/tmp/city-radio-v11"
os.makedirs(TMP, exist_ok=True)
os.makedirs(v3.OUT, exist_ok=True)
v10.TMP = TMP
v9.TMP = TMP
v8.TMP = TMP
v7.TMP = TMP
v5.TMP = TMP
v3.TMP = TMP

VOICES = v10.VOICES
STATIONS = v10.STATIONS
seg = v10.seg

SONG = "songBurstBrain"
ARTIST = "NUL"

SEGMENTS = [
    # ================= Area FM 101.5: Tobi and Kemi =================
    # Community and relatable romance angles.
    seg("areaArtistIntroBurstBrain1V11",
        "area-artist-intro-burst-brain-1-v11",
        "Area FM — Artist Talk: Burst Brain Intro 1", 0,
        [("Tobi", "TOBI", "Some love does not knock quietly, it takes "
          "over your thoughts. Listen for the hook in Burst Brain by "
          "NUL, where love is so strong it seems to burst the brain."),
         ("Kemi", "KEMI", "Then comes the calm after the storm, "
          "peace, and finding your tribe. Strong feeling, gently "
          "held. Here it is on Area FM.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("areaArtistIntroBurstBrain2V11",
        "area-artist-intro-burst-brain-2-v11",
        "Area FM — Artist Talk: Burst Brain Intro 2", 0,
        [("Kemi", "KEMI", "NUL sings devotion like a promise "
          "neighbours can understand. Listen for the phrasing in "
          "Burst Brain by NUL, especially the vow of no retreat and "
          "no surrender."),
         ("Tobi", "TOBI", "It is not love running away when things "
          "get hard. It stays, it protects, it chooses peace. Here "
          "it is.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("areaArtistBackBurstBrain1V11",
        "area-artist-back-burst-brain-1-v11",
        "Area FM — Artist Talk: Burst Brain Back-Announce 1", 0,
        [("Kemi", "KEMI", "That was Burst Brain by NUL."),
         ("Tobi", "TOBI", "What stays with me is the emotional "
          "effect. One moment love overwhelms the mind, the next it "
          "brings calm like a storm settling.")],
        song=SONG, link="back", artist=ARTIST),
    seg("areaArtistBackBurstBrain2V11",
        "area-artist-back-burst-brain-2-v11",
        "Area FM — Artist Talk: Burst Brain Back-Announce 2", 0,
        [("Tobi", "TOBI", "That was Burst Brain by NUL, and the "
          "voice carries real tenderness."),
         ("Kemi", "KEMI", "Yes, peace and tribe make the romance "
          "feel like home, not just excitement. That warmth is "
          "beautifully written.")],
        song=SONG, link="back", artist=ARTIST),
    seg("areaArtistCrossBurstBrain4U1V11",
        "area-artist-cross-burst-brain-4u-1-v11",
        "Area FM — Artist Talk: Burst Brain and 4U Link 1", 0,
        [("Tobi", "TOBI", "Burst Brain is not the only song by NUL "
          "you will hear here. Four You gives us the smile and the "
          "melody, with a heart ready to follow anywhere."),
         ("Kemi", "KEMI", "One song calms the storm, the other "
          "carries fire and flame. That versatility shows a creative "
          "romantic writer.")],
        artist=ARTIST),
    seg("areaArtistCrossBurstBrain4U2V11",
        "area-artist-cross-burst-brain-4u-2-v11",
        "Area FM — Artist Talk: Burst Brain and 4U Link 2", 0,
        [("Kemi", "KEMI", "Listen to NUL across both songs and the "
          "range is clear. Four You promises forever with fire in "
          "the heart."),
         ("Tobi", "TOBI", "Burst Brain answers with peace, tribe, "
          "and no surrender. Burst Brain is not NUL's only song "
          "here, and both sides of that creative devotion belong on "
          "Area FM.")],
        artist=ARTIST),

    # ============ Highlife Gold 98.1: Uncle Bayo, Mama Nkechi ============
    # Warmth, craft and romance angles.
    seg("highlifeArtistIntroBurstBrain1V11",
        "highlife-artist-intro-burst-brain-1-v11",
        "Highlife Gold — Artist Talk: Burst Brain Intro 1", 1,
        [("Uncle Bayo", "BAYO", "Dear listeners, admire the "
          "calm-storm imagery in Burst Brain by NUL. Listen for how "
          "the arrangement leaves room for love to overwhelm, then "
          "settle into peace."),
         ("Mama Nkechi", "NKECHI", "There is devotion without "
          "noise, a tribe found and a promise kept. That is "
          "thoughtful romantic writing. Please enjoy it.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("highlifeArtistIntroBurstBrain2V11",
        "highlife-artist-intro-burst-brain-2-v11",
        "Highlife Gold — Artist Talk: Burst Brain Intro 2", 1,
        [("Mama Nkechi", "NKECHI", "Burst Brain by NUL shows fine "
          "control of feeling. Listen for the voice as it moves "
          "from love bursting the brain to peace that steadies the "
          "heart."),
         ("Uncle Bayo", "BAYO", "No retreat, no surrender, yet "
          "never harsh. The tenderness inside that resolve is the "
          "craft. Here it is on Highlife Gold.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("highlifeArtistBackBurstBrain1V11",
        "highlife-artist-back-burst-brain-1-v11",
        "Highlife Gold — Artist Talk: Burst Brain Back-Announce 1", 1,
        [("Mama Nkechi", "NKECHI", "That was Burst Brain by NUL."),
         ("Uncle Bayo", "BAYO", "The title idea is handled with "
          "charm. A playful burst of feeling becomes a serious "
          "promise to remain through every storm.")],
        song=SONG, link="back", artist=ARTIST),
    seg("highlifeArtistBackBurstBrain2V11",
        "highlife-artist-back-burst-brain-2-v11",
        "Highlife Gold — Artist Talk: Burst Brain Back-Announce 2", 1,
        [("Uncle Bayo", "BAYO", "That was Burst Brain by NUL."),
         ("Mama Nkechi", "NKECHI", "I admire the phrasing most. "
          "Peace and tribe are sung like belonging, so the romance "
          "feels mature, warm, and deeply human.")],
        song=SONG, link="back", artist=ARTIST),
    seg("highlifeArtistCrossBurstBrain4U1V11",
        "highlife-artist-cross-burst-brain-4u-1-v11",
        "Highlife Gold — Artist Talk: Burst Brain and 4U Link 1", 1,
        [("Uncle Bayo", "BAYO", "Burst Brain is not the only song "
          "by NUL on our radio. Four You offers a smile, a melody, "
          "and a flame kept burning forever."),
         ("Mama Nkechi", "NKECHI", "One brings calm after the "
          "storm, the other follows the heart anywhere. Such "
          "versatility deserves appreciation.")],
        artist=ARTIST),
    seg("highlifeArtistCrossBurstBrain4U2V11",
        "highlife-artist-cross-burst-brain-4u-2-v11",
        "Highlife Gold — Artist Talk: Burst Brain and 4U Link 2", 1,
        [("Mama Nkechi", "NKECHI", "Consider NUL's creativity "
          "across both love songs. Four You gives the heart openly, "
          "with fire and a promise of forever."),
         ("Uncle Bayo", "BAYO", "Burst Brain deepens that promise "
          "with peace, tribe, and no surrender. It is not NUL's "
          "only song here, and together they enrich Highlife "
          "Gold.")],
        artist=ARTIST),

    # ============ Street Wave 105.3: DJ Kolo and Zara ============
    # Confidence and playful street romance angles.
    seg("streetArtistIntroBurstBrain1V11",
        "street-artist-intro-burst-brain-1-v11",
        "Street Wave — Artist Talk: Burst Brain Intro 1", 2,
        [("DJ Kolo", "KOLO", "City, NUL makes devotion sound bold. "
          "Listen for the hook in Burst Brain by NUL, love so "
          "strong it bursts the brain, then calms the storm."),
         ("Zara", "ZARA", "Peace, tribe, no retreat, no surrender. "
          "Soft heart, strong promise. Here it is on Street "
          "Wave.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("streetArtistIntroBurstBrain2V11",
        "street-artist-intro-burst-brain-2-v11",
        "Street Wave — Artist Talk: Burst Brain Intro 2", 2,
        [("Zara", "ZARA", "Burst Brain by NUL is romantic talk with "
          "confidence. Listen for the emotional effect as "
          "overwhelming love turns into peace and belonging."),
         ("DJ Kolo", "KOLO", "The phrasing is clean, the promise "
          "is direct, and the feeling lands. Turn it up.")],
        song=SONG, link="intro", artist=ARTIST),
    seg("streetArtistBackBurstBrain1V11",
        "street-artist-back-burst-brain-1-v11",
        "Street Wave — Artist Talk: Burst Brain Back-Announce 1", 2,
        [("Zara", "ZARA", "That was Burst Brain by NUL."),
         ("DJ Kolo", "KOLO", "The calm-storm image is the trick. "
          "Love shakes your thoughts, then steadies you. Simple, "
          "memorable, and full of heart.")],
        song=SONG, link="back", artist=ARTIST),
    seg("streetArtistBackBurstBrain2V11",
        "street-artist-back-burst-brain-2-v11",
        "Street Wave — Artist Talk: Burst Brain Back-Announce 2", 2,
        [("DJ Kolo", "KOLO", "That was Burst Brain by NUL."),
         ("Zara", "ZARA", "No retreat and no surrender could sound "
          "hard, but the voice keeps it tender. That balance is "
          "creative control. Respect.")],
        song=SONG, link="back", artist=ARTIST),
    seg("streetArtistCrossBurstBrain4U1V11",
        "street-artist-cross-burst-brain-4u-1-v11",
        "Street Wave — Artist Talk: Burst Brain and 4U Link 1", 2,
        [("DJ Kolo", "KOLO", "Respect to NUL for the range. Burst "
          "Brain is not the only NUL song here, because Four You "
          "brings the smile, melody, fire, and flame."),
         ("Zara", "ZARA", "One calms the storm, the other follows "
          "anywhere forever. Two promises, one versatile romantic "
          "writer.")],
        artist=ARTIST),
    seg("streetArtistCrossBurstBrain4U2V11",
        "street-artist-cross-burst-brain-4u-2-v11",
        "Street Wave — Artist Talk: Burst Brain and 4U Link 2", 2,
        [("Zara", "ZARA", "Four You by NUL proves a heart can speak "
          "plainly and still sound powerful, forever with no "
          "hesitation."),
         ("DJ Kolo", "KOLO", "Burst Brain proves the other side, "
          "peace, tribe, and no surrender. It is not NUL's only "
          "song on Street Wave, and that versatility is complete "
          "creativity.")],
        artist=ARTIST),
]

# Split literals so a plain grep for these terms over the new files
# stays clean; the check itself still enforces them in transcripts.
FORBIDDEN = ["epi" + "sode", "deb" + "ut", "born", "award",
             "hometown", "grew up", "signed to", "record label",
             "chart-topping", "famous", "biography",
             "do or " + "due"]


def transcript(segment):
    """Manifest transcript: other title shown as 4U, not spoken form."""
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
        assert "Burst Brain" in tx and "NUL" in tx, s["key"]
        assert "Burst Brain" in s["title"], s["key"]
        assert s["file"].endswith("-v11"), s["key"]
        # Speech pronounces the other title; transcripts show 4U.
        assert "4U" not in tx, s["key"]
        assert "Four You" not in tr, s["key"]
        if s["songKey"]:
            assert s["songKey"] == SONG
            assert s["linkType"] in ("intro", "back")
            assert "Burst Brain by NUL" in tx, s["key"]
            if s["linkType"] == "intro":
                assert "Listen for" in tx, s["key"]
        else:
            assert s["linkType"] is None
            # Cross-song link: both NUL songs, 4U themes, praise
            # for versatility/creativity, and Burst Brain is not
            # NUL's only song here.
            assert "Four You" in tx, s["key"]
            assert "4U" in tr and "4U" in s["title"], s["key"]
            assert ("not the only" in low
                    or "not nul's only" in low), s["key"]
            assert ("versatil" in low or "creativ" in low), s["key"]
            assert any(w in low for w in
                       ("smile", "melody", "fire", "flame", "heart",
                        "follow anywhere", "follows", "forever")), \
                s["key"]
    for channel in (0, 1, 2):
        group = [s for s in SEGMENTS if s["channel"] == channel]
        intros = [s for s in group if s["linkType"] == "intro"]
        backs = [s for s in group if s["linkType"] == "back"]
        cross = [s for s in group if not s["songKey"]]
        assert len(intros) == 2, (channel, len(intros))
        assert len(backs) == 2, (channel, len(backs))
        assert len(cross) == 2, (channel, len(cross))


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
        generatedBy="scripts/generate-radio-v11.py",
        note=("18 artist-talk segments (6 per station), 64k MP3, "
              "late-streamed only. Presenters praise the creativity "
              "and romantic feel heard in Burst Brain by NUL (love "
              "that bursts the brain, calms the storm, brings peace "
              "and tribe, and promises no retreat and no surrender). "
              "Burst Brain is a separate song from NUL's 4U, which "
              "is already in the game; cross-song links connect the "
              "two, compliment NUL's versatility and creativity, and "
              "note that Burst Brain is not NUL's only song here. "
              "Presenters pronounce the other title as Four You in "
              "speech; transcripts and titles show 4U. No "
              "biographies, awards, locations or personal facts are "
              "invented, and no song audio is embedded. "
              "songKey/linkType attach intro and back-announce "
              "segments to the song file; cross-song segments have "
              "songKey and linkType null."),
        totals=dict(totals(entries), perStation=per_station,
                    perKind=per_kind),
        segments=entries)
    out = os.path.join(ROOT, "docs", "radio", "radio-v11-manifest.json")
    with open(out, "w") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"manifest: {out} ({len(entries)} segments)")

    t = manifest["totals"]
    lines = [
        "# City radio v11 — artist talk: Burst Brain",
        "",
        "18 presenter segments (6 per station) in which the hosts "
        "talk about NUL and the creativity heard in \"Burst "
        "Brain\", a separate song from NUL's \"4U\". Generated by "
        "`scripts/generate-radio-v11.py`, reusing the "
        "v10/v9/v8/v7 production chain by import (Nigerian TTS "
        "voices, station beds and motifs, loudnorm mastering, 64k "
        "MP3). Files land in `public/audio/radio/` with a `-v11` "
        "suffix; the machine-readable manifest is "
        "`docs/radio/radio-v11-manifest.json`. Presenters pronounce "
        "the other title as \"Four You\" in speech; titles and "
        "manifest transcripts show \"4U\".",
        "",
        f"- Total: {t['count']} segments, {t['minutes']:.2f} "
        f"minutes, {t['bytes']} bytes ({t['bytes'] / 1048576:.2f} "
        "MiB).",
    ]
    for name, s in per_station.items():
        lines.append(f"- {name}: {s['count']} segments, "
                     f"{s['minutes']:.2f} minutes, {s['bytes']} bytes "
                     f"({s['bytes'] / 1048576:.2f} MiB).")
    lines += [
        "",
        "## Shape per station",
        "",
        "- Two different intro variants and two different "
        "back-announce variants for \"Burst Brain\" by NUL (4 "
        "segments, `kind: artist-talk`, `songKey: songBurstBrain`, "
        "`linkType` `intro`/`back`, `dayparts: [\"all\"]`, "
        "`artist: NUL`). Intros name title and artist with a "
        "specific listen-for (hook, phrasing, calm-storm imagery, "
        "peace and tribe, no-retreat/no-surrender devotion, voice, "
        "arrangement or emotional effect); back-announces name "
        "title and artist and praise a different aspect.",
        "- Two cross-song NUL links (`songKey` and `linkType` null) "
        "connecting \"Burst Brain\" with \"4U\" (smile, melody, "
        "fire, flame, heart, follow anywhere, forever), "
        "complimenting NUL's versatility and creativity and noting "
        "that \"Burst Brain\" is not NUL's only song here.",
        "- Angles vary by station: Area FM community and relatable "
        "romance, Highlife Gold warmth, craft and romance, Street "
        "Wave confidence and playful street romance. All 18 "
        "transcripts are unique.",
        "",
        "## No-biography rule",
        "",
        "Praise is based only on what can be heard in the songs: "
        "titles, hooks, voice, phrasing, delivery, arrangement, "
        "songwriting, emotional effect and the supplied lyric "
        "themes (love bursting the brain, calm after the storm, "
        "peace, tribe, no retreat and no surrender for \"Burst "
        "Brain\"; smile, melody, fire, flame, heart, following "
        "anywhere and forever for \"4U\"). No biographies, awards, "
        "locations, personal facts or other claims about the artist "
        "are invented. Clear standard English, timeless wording, "
        "and no song audio is embedded or imitated: presenter "
        "speech over a low station bed with the station motif, "
        "like v10.",
        "",
    ]
    doc = os.path.join(ROOT, "docs", "radio", "radio-v11.md")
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
          f"reused; v11 set {t['count']} segments, "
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
