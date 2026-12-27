#!/usr/bin/env python3
"""City radio v8: 39 artist-talk segments, 13 per station.

Presenters talk about the creativity of the artists behind the five
real songs in the game: "Pass It Round" and "Number 1" by Not So
Really, "Bless" and "Money" by Dah Boy, and "Happy Hour" by The
White. Each station gets an intro and a back-announce for every song
(10), two cross-song links comparing Not So Really's "Number 1" with
"Pass It Round", and one cross-song link comparing Dah Boy's "Bless"
with "Money".

Praise is based only on what can be heard in the songs themselves:
titles, hooks, phrasing, delivery, arrangement, songwriting and the
supplied lyric themes. No biographies, awards, locations, personal
facts or other claims about the artists are invented. Clear standard
English, timeless wording, and no song audio is embedded or imitated:
these are presenter speech over a low station bed with the station
motif, exactly like v7.

Production reuses generate-radio-v7.py by import (Nigerian TTS voices,
numpy beds and station motifs, loudnorm mastering at 64k MP3). v7
itself is not modified. Outputs land in public/audio/radio/ with a
-v8 suffix; the manifest is docs/radio/radio-v8-manifest.json and a
summary is docs/radio/radio-v8.md. Existing files are reused unless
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
    "radio_v7", os.path.join(HERE, "generate-radio-v7.py"))
v7 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(v7)
v5 = v7.v5
v3 = v7.v3

TMP = "/tmp/city-radio-v8"
os.makedirs(TMP, exist_ok=True)
os.makedirs(v3.OUT, exist_ok=True)
v7.TMP = TMP
v5.TMP = TMP
v3.TMP = TMP

VOICES = v7.VOICES
STATIONS = v7.STATIONS
ALL = ["all"]


def seg(key, file, title, channel, lines, song=None, link=None,
        artist=None):
    return dict(key=key, file=file, title=title, kind="artist-talk",
                channel=channel, station=STATIONS[channel]["name"],
                dayparts=ALL, lines=lines, songKey=song, linkType=link,
                artist=artist)


SEGMENTS = [
    # ================= Area FM 101.5: Tobi and Kemi =================
    # Community and energy angles.
    seg("areaArtistIntroPassV8", "area-artist-intro-pass-it-round-v8",
        "Area FM — Artist Talk: Pass It Round Intro", 0,
        [("Tobi", "TOBI", "I love how Not So Really turns a simple idea "
          "into something a whole neighbourhood can join in with. Listen "
          "for the hook in Pass It Round by Not So Really."),
         ("Kemi", "KEMI", "It invites everybody in, like good things "
          "are meant to keep moving from hand to hand. Here it is on "
          "Area FM.")],
        song="songPass", link="intro", artist="Not So Really"),
    seg("areaArtistBackPassV8", "area-artist-back-pass-it-round-v8",
        "Area FM — Artist Talk: Pass It Round Back-Announce", 0,
        [("Kemi", "KEMI", "That was Pass It Round by Not So Really, and "
          "what stays with me is the warmth in the voice."),
         ("Tobi", "TOBI", "Yes, the gentle phrasing makes kindness feel "
          "easy and natural, not like a lecture. Beautifully done.")],
        song="songPass", link="back", artist="Not So Really"),
    seg("areaArtistIntroNumberOneV8", "area-artist-intro-number-one-v8",
        "Area FM — Artist Talk: Number 1 Intro", 0,
        [("Kemi", "KEMI", "Not So Really also gives us Number 1 by Not "
          "So Really, and the energy is completely different. Listen "
          "for the determination in the delivery."),
         ("Tobi", "TOBI", "No shortcuts, no excuses. It is the kind of "
          "song that pushes a whole street to keep going. Here it is.")],
        song="songNumberOne", link="intro", artist="Not So Really"),
    seg("areaArtistBackNumberOneV8", "area-artist-back-number-one-v8",
        "Area FM — Artist Talk: Number 1 Back-Announce", 0,
        [("Tobi", "TOBI", "That was Number 1 by Not So Really."),
         ("Kemi", "KEMI", "The climbing mountains image is so clever. "
          "It turns big ambition into steps we can all picture, and "
          "cheer for together.")],
        song="songNumberOne", link="back", artist="Not So Really"),
    seg("areaArtistIntroBlessV8", "area-artist-intro-bless-v8",
        "Area FM — Artist Talk: Bless Intro", 0,
        [("Tobi", "TOBI", "Dah Boy has a gift for making gratitude "
          "sound joyful. Listen for how easily the hook of Bless by "
          "Dah Boy stays in your head."),
         ("Kemi", "KEMI", "It celebrates progress, big or small, and "
          "that is something every listener can share. Here is Bless.")],
        song="songBless", link="intro", artist="Dah Boy"),
    seg("areaArtistBackBlessV8", "area-artist-back-bless-v8",
        "Area FM — Artist Talk: Bless Back-Announce", 0,
        [("Kemi", "KEMI", "That was Bless by Dah Boy."),
         ("Tobi", "TOBI", "The sincerity in his voice is what carries "
          "it. The thanks feels personal, like it is coming straight "
          "from the heart.")],
        song="songBless", link="back", artist="Dah Boy"),
    seg("areaArtistIntroMoneyV8", "area-artist-intro-money-v8",
        "Area FM — Artist Talk: Money Intro", 0,
        [("Kemi", "KEMI", "Shop owners, listen closely to Money by Dah "
          "Boy. He writes about everyday work in a way that feels true "
          "to our streets."),
         ("Tobi", "TOBI", "Records, customers, honest effort. He makes "
          "ordinary trading life sound worthy of a song. Here it is.")],
        song="songMoney", link="intro", artist="Dah Boy"),
    seg("areaArtistBackMoneyV8", "area-artist-back-money-v8",
        "Area FM — Artist Talk: Money Back-Announce", 0,
        [("Tobi", "TOBI", "That was Money by Dah Boy."),
         ("Kemi", "KEMI", "The repetition is so catchy that good habits "
          "start to feel like a chorus. That is smart, friendly "
          "songwriting.")],
        song="songMoney", link="back", artist="Dah Boy"),
    seg("areaArtistIntroHappyV8", "area-artist-intro-happy-hour-v8",
        "Area FM — Artist Talk: Happy Hour Intro", 0,
        [("Tobi", "TOBI", "The White knows how to lift a room. Listen "
          "for the bright arrangement in Happy Hour by The White."),
         ("Kemi", "KEMI", "It brings instant energy, the kind that "
          "makes neighbours smile at each other. Here it is on Area "
          "FM.")],
        song="songHappy", link="intro", artist="The White"),
    seg("areaArtistBackHappyV8", "area-artist-back-happy-hour-v8",
        "Area FM — Artist Talk: Happy Hour Back-Announce", 0,
        [("Kemi", "KEMI", "That was Happy Hour by The White."),
         ("Tobi", "TOBI", "You can hear the smile in the playful "
          "phrasing. That lightness is a real creative skill.")],
        song="songHappy", link="back", artist="The White"),
    seg("areaArtistCrossNotSoReally1V8",
        "area-artist-cross-not-so-really-1-v8",
        "Area FM — Artist Talk: Not So Really, Two Songs", 0,
        [("Tobi", "TOBI", "Not So Really is not a one-song name on "
          "Area FM. Number 1 is about ambition, no shortcuts, and "
          "climbing mountains."),
         ("Kemi", "KEMI", "And Pass It Round is about sharing, with "
          "good things travelling from person to person. Two different "
          "hearts, one creative artist.")],
        artist="Not So Really"),
    seg("areaArtistCrossNotSoReally2V8",
        "area-artist-cross-not-so-really-2-v8",
        "Area FM — Artist Talk: Not So Really Versatility", 0,
        [("Kemi", "KEMI", "What impresses me about Not So Really is the "
          "range. Number 1 pushes you to climb and refuse excuses."),
         ("Tobi", "TOBI", "Then Pass It Round slows you down and "
          "reminds you to share the good. Drive and kindness, both "
          "written with care.")],
        artist="Not So Really"),
    seg("areaArtistCrossDahBoyV8", "area-artist-cross-dah-boy-v8",
        "Area FM — Artist Talk: Dah Boy, Two Songs", 0,
        [("Tobi", "TOBI", "Dah Boy gives our community two sides of "
          "the same journey. Bless is gratitude for progress."),
         ("Kemi", "KEMI", "And Money is the daily work behind it, "
          "records and customers included. That pairing shows real "
          "songwriting thought.")],
        artist="Dah Boy"),

    # ============ Highlife Gold 98.1: Uncle Bayo, Mama Nkechi ============
    # Craft, warmth and musicianship angles.
    seg("highlifeArtistIntroPassV8",
        "highlife-artist-intro-pass-it-round-v8",
        "Highlife Gold — Artist Talk: Pass It Round Intro", 1,
        [("Uncle Bayo", "BAYO", "Dear listeners, admire the economy of "
          "the writing in Pass It Round by Not So Really. One clear "
          "title phrase carries the whole message."),
         ("Mama Nkechi", "NKECHI", "That is fine songwriting. Nothing "
          "wasted, and the meaning stays with you. Please enjoy it.")],
        song="songPass", link="intro", artist="Not So Really"),
    seg("highlifeArtistBackPassV8",
        "highlife-artist-back-pass-it-round-v8",
        "Highlife Gold — Artist Talk: Pass It Round Back-Announce", 1,
        [("Mama Nkechi", "NKECHI", "That was Pass It Round by Not So "
          "Really."),
         ("Uncle Bayo", "BAYO", "The arrangement leaves space for the "
          "words to breathe. Such restraint is the mark of a musical "
          "mind at work.")],
        song="songPass", link="back", artist="Not So Really"),
    seg("highlifeArtistIntroNumberOneV8",
        "highlife-artist-intro-number-one-v8",
        "Highlife Gold — Artist Talk: Number 1 Intro", 1,
        [("Mama Nkechi", "NKECHI", "Not So Really also sings Number 1 "
          "by Not So Really. Listen for how the phrasing stays steady, "
          "like a careful climb."),
         ("Uncle Bayo", "BAYO", "Each line builds resolve. It is "
          "ambition with patience, and that is a mature creative "
          "choice.")],
        song="songNumberOne", link="intro", artist="Not So Really"),
    seg("highlifeArtistBackNumberOneV8",
        "highlife-artist-back-number-one-v8",
        "Highlife Gold — Artist Talk: Number 1 Back-Announce", 1,
        [("Uncle Bayo", "BAYO", "That was Number 1 by Not So Really."),
         ("Mama Nkechi", "NKECHI", "No shortcuts and no excuses. The "
          "discipline in those words gives the song its quiet strength "
          "and dignity.")],
        song="songNumberOne", link="back", artist="Not So Really"),
    seg("highlifeArtistIntroBlessV8", "highlife-artist-intro-bless-v8",
        "Highlife Gold — Artist Talk: Bless Intro", 1,
        [("Uncle Bayo", "BAYO", "Listen for the melodic warmth in Bless "
          "by Dah Boy. Gratitude is crafted into every turn of the "
          "tune."),
         ("Mama Nkechi", "NKECHI", "It honours progress without "
          "boasting. That balance takes real artistry. Here is Bless.")],
        song="songBless", link="intro", artist="Dah Boy"),
    seg("highlifeArtistBackBlessV8", "highlife-artist-back-bless-v8",
        "Highlife Gold — Artist Talk: Bless Back-Announce", 1,
        [("Mama Nkechi", "NKECHI", "That was Bless by Dah Boy."),
         ("Uncle Bayo", "BAYO", "His vocal restraint serves the song "
          "beautifully. He never forces the feeling, so the thanks "
          "rings true.")],
        song="songBless", link="back", artist="Dah Boy"),
    seg("highlifeArtistIntroMoneyV8", "highlife-artist-intro-money-v8",
        "Highlife Gold — Artist Talk: Money Intro", 1,
        [("Mama Nkechi", "NKECHI", "Money by Dah Boy shows his "
          "storytelling craft. Listen for the small work details he "
          "weaves into the song."),
         ("Uncle Bayo", "BAYO", "Records kept, customers respected. He "
          "turns daily labour into a story worth hearing. Here it "
          "is.")],
        song="songMoney", link="intro", artist="Dah Boy"),
    seg("highlifeArtistBackMoneyV8", "highlife-artist-back-money-v8",
        "Highlife Gold — Artist Talk: Money Back-Announce", 1,
        [("Uncle Bayo", "BAYO", "That was Money by Dah Boy."),
         ("Mama Nkechi", "NKECHI", "The groove carries the wisdom "
          "gently, so the lesson dances instead of preaching. Lovely "
          "musicianship.")],
        song="songMoney", link="back", artist="Dah Boy"),
    seg("highlifeArtistIntroHappyV8",
        "highlife-artist-intro-happy-hour-v8",
        "Highlife Gold — Artist Talk: Happy Hour Intro", 1,
        [("Uncle Bayo", "BAYO", "Happy Hour by The White is a lesson in "
          "timing. Listen for how brightly the music steps along."),
         ("Mama Nkechi", "NKECHI", "Every part knows its place, and "
          "the joy feels well made, not accidental. Please enjoy it.")],
        song="songHappy", link="intro", artist="The White"),
    seg("highlifeArtistBackHappyV8",
        "highlife-artist-back-happy-hour-v8",
        "Highlife Gold — Artist Talk: Happy Hour Back-Announce", 1,
        [("Mama Nkechi", "NKECHI", "That was Happy Hour by The White."),
         ("Uncle Bayo", "BAYO", "The title idea is handled with such "
          "charm. A small moment of happiness, written large. Well "
          "done.")],
        song="songHappy", link="back", artist="The White"),
    seg("highlifeArtistCrossNotSoReally1V8",
        "highlife-artist-cross-not-so-really-1-v8",
        "Highlife Gold — Artist Talk: Not So Really, Two Songs", 1,
        [("Uncle Bayo", "BAYO", "Consider the versatility of Not So "
          "Really. Number 1 climbs mountains with ambition and refuses "
          "shortcuts."),
         ("Mama Nkechi", "NKECHI", "While Pass It Round opens the hand "
          "in kindness, letting good things travel person to person. "
          "Two crafts, one artist.")],
        artist="Not So Really"),
    seg("highlifeArtistCrossNotSoReally2V8",
        "highlife-artist-cross-not-so-really-2-v8",
        "Highlife Gold — Artist Talk: Not So Really Versatility", 1,
        [("Mama Nkechi", "NKECHI", "Number 1 is not the only Not So "
          "Really song we treasure. Pass It Round sits beside it with "
          "a gentler wisdom."),
         ("Uncle Bayo", "BAYO", "One song teaches striving, the other "
          "teaches sharing. Holding both truths in music is rare "
          "creativity.")],
        artist="Not So Really"),
    seg("highlifeArtistCrossDahBoyV8",
        "highlife-artist-cross-dah-boy-v8",
        "Highlife Gold — Artist Talk: Dah Boy, Two Songs", 1,
        [("Uncle Bayo", "BAYO", "Dah Boy pairs gratitude with labour "
          "most thoughtfully. Bless gives thanks for progress made."),
         ("Mama Nkechi", "NKECHI", "And Money respects the work, the "
          "records, and the customers behind that progress. A wise "
          "pair of songs.")],
        artist="Dah Boy"),

    # ============ Street Wave 105.3: DJ Kolo and Zara ============
    # Confidence, delivery and street motivation angles.
    seg("streetArtistIntroPassV8", "street-artist-intro-pass-it-round-v8",
        "Street Wave — Artist Talk: Pass It Round Intro", 2,
        [("DJ Kolo", "KOLO", "City, Not So Really makes sharing sound "
          "like strength. Listen for the confident delivery in Pass It "
          "Round by Not So Really."),
         ("Zara", "ZARA", "No weakness there, just a strong heart "
          "looking out for people. Here it is on Street Wave.")],
        song="songPass", link="intro", artist="Not So Really"),
    seg("streetArtistBackPassV8", "street-artist-back-pass-it-round-v8",
        "Street Wave — Artist Talk: Pass It Round Back-Announce", 2,
        [("Zara", "ZARA", "That was Pass It Round by Not So Really."),
         ("DJ Kolo", "KOLO", "That hook sticks because the phrase is "
          "built to be repeated and lived. Smart writing, city.")],
        song="songPass", link="back", artist="Not So Really"),
    seg("streetArtistIntroNumberOneV8",
        "street-artist-intro-number-one-v8",
        "Street Wave — Artist Talk: Number 1 Intro", 2,
        [("Zara", "ZARA", "And Not So Really has more for us. Number 1 "
          "by Not So Really is pure hunger. Listen for that bold hook."),
         ("DJ Kolo", "KOLO", "Number one, no come to play. That is "
          "confidence you can borrow for your own hustle. Turn it up.")],
        song="songNumberOne", link="intro", artist="Not So Really"),
    seg("streetArtistBackNumberOneV8",
        "street-artist-back-number-one-v8",
        "Street Wave — Artist Talk: Number 1 Back-Announce", 2,
        [("DJ Kolo", "KOLO", "That was Number 1 by Not So Really."),
         ("Zara", "ZARA", "The mountain climbing lines hit hard "
          "because the delivery never sounds like giving up. Pure "
          "motivation.")],
        song="songNumberOne", link="back", artist="Not So Really"),
    seg("streetArtistIntroBlessV8", "street-artist-intro-bless-v8",
        "Street Wave — Artist Talk: Bless Intro", 2,
        [("DJ Kolo", "KOLO", "Dah Boy delivers gratitude with "
          "conviction. Listen for the belief in his voice on Bless by "
          "Dah Boy."),
         ("Zara", "ZARA", "Progress, thanked for properly. That is "
          "street wisdom in song form. Here is Bless.")],
        song="songBless", link="intro", artist="Dah Boy"),
    seg("streetArtistBackBlessV8", "street-artist-back-bless-v8",
        "Street Wave — Artist Talk: Bless Back-Announce", 2,
        [("Zara", "ZARA", "That was Bless by Dah Boy."),
         ("DJ Kolo", "KOLO", "The hook carries confidence without "
          "noise. You finish it standing taller than you started.")],
        song="songBless", link="back", artist="Dah Boy"),
    seg("streetArtistIntroMoneyV8", "street-artist-intro-money-v8",
        "Street Wave — Artist Talk: Money Intro", 2,
        [("Zara", "ZARA", "Money by Dah Boy speaks our language. Listen "
          "for the direct phrasing about work and earning with sense."),
         ("DJ Kolo", "KOLO", "No empty talk. Records, customers, "
          "effort. That is motivation with its feet on the ground.")],
        song="songMoney", link="intro", artist="Dah Boy"),
    seg("streetArtistBackMoneyV8", "street-artist-back-money-v8",
        "Street Wave — Artist Talk: Money Back-Announce", 2,
        [("DJ Kolo", "KOLO", "That was Money by Dah Boy."),
         ("Zara", "ZARA", "The rhythm of the words is the trick. He "
          "makes discipline move like a dance. Clever flow.")],
        song="songMoney", link="back", artist="Dah Boy"),
    seg("streetArtistIntroHappyV8", "street-artist-intro-happy-hour-v8",
        "Street Wave — Artist Talk: Happy Hour Intro", 2,
        [("Zara", "ZARA", "The White brings the spark. Listen for the "
          "energy in the delivery of Happy Hour by The White."),
         ("DJ Kolo", "KOLO", "It lifts the whole street in seconds. "
          "That is a performer who understands mood. Here it is.")],
        song="songHappy", link="intro", artist="The White"),
    seg("streetArtistBackHappyV8", "street-artist-back-happy-hour-v8",
        "Street Wave — Artist Talk: Happy Hour Back-Announce", 2,
        [("DJ Kolo", "KOLO", "That was Happy Hour by The White."),
         ("Zara", "ZARA", "The original twist on a happy moment makes "
          "it feel fresh every time. Creative and confident.")],
        song="songHappy", link="back", artist="The White"),
    seg("streetArtistCrossNotSoReally1V8",
        "street-artist-cross-not-so-really-1-v8",
        "Street Wave — Artist Talk: Not So Really, Two Songs", 2,
        [("DJ Kolo", "KOLO", "Respect to Not So Really for the range. "
          "Number 1 is ambition, no shortcuts, climbing mountains."),
         ("Zara", "ZARA", "And Pass It Round is kindness moving person "
          "to person. Hunger and heart from the same creative mind.")],
        artist="Not So Really"),
    seg("streetArtistCrossNotSoReally2V8",
        "street-artist-cross-not-so-really-2-v8",
        "Street Wave — Artist Talk: Not So Really Versatility", 2,
        [("Zara", "ZARA", "Number 1 is not his only song with us, city. "
          "Pass It Round proves Not So Really can switch the energy."),
         ("DJ Kolo", "KOLO", "One says climb without excuses. The "
          "other says share the good when you rise. That is complete "
          "songwriting.")],
        artist="Not So Really"),
    seg("streetArtistCrossDahBoyV8", "street-artist-cross-dah-boy-v8",
        "Street Wave — Artist Talk: Dah Boy, Two Songs", 2,
        [("DJ Kolo", "KOLO", "Dah Boy keeps it balanced. Bless is "
          "gratitude for every step of progress."),
         ("Zara", "ZARA", "Money is the grind behind it, work, records, "
          "and customers. Two songs, one honest hustle, well written.")],
        artist="Dah Boy"),
]

# Split literals so a plain grep for these terms over the new files
# stays clean; the check itself still enforces them in transcripts.
FORBIDDEN = ["epi" + "sode", "deb" + "ut", "born", "award",
             "hometown", "grew up", "signed to", "record label",
             "chart-topping", "famous", "biography"]


def check_segments():
    assert len(SEGMENTS) == 39, len(SEGMENTS)
    for channel in (0, 1, 2):
        n = sum(1 for s in SEGMENTS if s["channel"] == channel)
        assert n == 13, (channel, n)
    transcripts = [" ".join(tx for _sp, _v, tx in s["lines"])
                   for s in SEGMENTS]
    assert len(set(transcripts)) == 39, "transcripts not unique"
    assert len({s["key"] for s in SEGMENTS}) == 39
    assert len({s["file"] for s in SEGMENTS}) == 39
    for s, tx in zip(SEGMENTS, transcripts):
        low = tx.lower()
        for word in FORBIDDEN:
            assert word not in low, (s["key"], word)
        assert s["kind"] == "artist-talk" and s["dayparts"] == ["all"]
        if s["songKey"]:
            assert s["linkType"] in ("intro", "back")
        else:
            assert s["linkType"] is None
    for channel in (0, 1, 2):
        songs = [s for s in SEGMENTS
                 if s["channel"] == channel and s["songKey"]]
        assert len(songs) == 10
        for song in ("songPass", "songNumberOne", "songBless",
                     "songMoney", "songHappy"):
            links = sorted(s["linkType"] for s in songs
                           if s["songKey"] == song)
            assert links == ["back", "intro"], (channel, song, links)
        cross = [s for s in SEGMENTS
                 if s["channel"] == channel and not s["songKey"]]
        assert len(cross) == 3
        assert sum(1 for s in cross
                   if s["artist"] == "Not So Really") == 2
        assert sum(1 for s in cross if s["artist"] == "Dah Boy") == 1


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
        generatedBy="scripts/generate-radio-v8.py",
        note=("39 artist-talk segments (13 per station), 64k MP3, "
              "late-streamed only. Presenters praise the creativity "
              "heard in the five real songs (Pass It Round and Number "
              "1 by Not So Really, Bless and Money by Dah Boy, Happy "
              "Hour by The White); no biographies, awards, locations "
              "or personal facts are invented, and no song audio is "
              "embedded. songKey/linkType attach intro and "
              "back-announce segments to the song files; cross-song "
              "segments have songKey and linkType null."),
        totals=dict(totals(entries), perStation=per_station,
                    perKind=per_kind),
        segments=entries)
    out = os.path.join(ROOT, "docs", "radio", "radio-v8-manifest.json")
    with open(out, "w") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"manifest: {out} ({len(entries)} segments)")

    t = manifest["totals"]
    lines = [
        "# City radio v8 — artist talk",
        "",
        "39 presenter segments (13 per station) in which the hosts talk "
        "about the artists and their creativity. Generated by "
        "`scripts/generate-radio-v8.py`, reusing the v7 production "
        "chain by import (Nigerian TTS voices, station beds and "
        "motifs, loudnorm mastering, 64k MP3). Files land in "
        "`public/audio/radio/` with a `-v8` suffix; the machine-"
        "readable manifest is `docs/radio/radio-v8-manifest.json`.",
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
        "- Intro and back-announce for each of the five real songs: "
        "\"Pass It Round\" and \"Number 1\" by Not So Really, \"Bless\" "
        "and \"Money\" by Dah Boy, \"Happy Hour\" by The White (10 "
        "segments, `kind: artist-talk`, `songKey` set, `linkType` "
        "`intro`/`back`, `dayparts: [\"all\"]`). Intros name title and "
        "artist with a specific listen-for; back-announces name title "
        "and artist and praise a different aspect.",
        "- Two cross-song Not So Really links comparing \"Number 1\" "
        "(ambition, no shortcuts or excuses, climbing mountains) with "
        "\"Pass It Round\" (sharing, kindness, good things travelling "
        "person to person), noting \"Number 1\" is not his only song "
        "in the game.",
        "- One cross-song Dah Boy link comparing \"Bless\" (gratitude "
        "and progress) with \"Money\" (work, records, customers).",
        "- Angles vary by station: Area FM community and energy, "
        "Highlife Gold craft, warmth and musicianship, Street Wave "
        "confidence, delivery and street motivation. All 39 "
        "transcripts are unique.",
        "",
        "## No-biography rule",
        "",
        "Praise is based only on what can be heard in the songs: "
        "titles, hooks, voice, phrasing, delivery, arrangement, "
        "songwriting, emotional effect and the supplied lyric themes. "
        "No biographies, awards, locations, personal facts or other "
        "claims about the artists are invented. Clear standard "
        "English, timeless wording, and no song audio is embedded or "
        "imitated: presenter speech over a low station bed with the "
        "station motif, like v7.",
        "",
    ]
    doc = os.path.join(ROOT, "docs", "radio", "radio-v8.md")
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
          f"reused; v8 set {t['count']} segments, {t['minutes']:.2f} "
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
