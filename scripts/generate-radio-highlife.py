#!/usr/bin/env python3
"""Highlife Gold 98.1 scripted programming: morning show + dayparts.

Original script in docs/radio/highlife-gold.md, written in
clear standard English throughout. Presenters Uncle Bayo (v3.M_RICH)
and Mama Nkechi (v3.F_WARM) carry the station, with a distinct station
announcer (v3.M_AD), advert announcer (v3.F_AD), and news reader
(v3.F_NEWS).

The Golden Morning show introduces "Bless" by Dah Boy but does not
embed it; the game playlist can play the existing uploaded song file
immediately after that scene. The presenter intro/back files likewise
only talk about the uploaded songs ("Bless" by Dah Boy, "Pass It
Round" by Not So Really, "Happy Hour" by The White); no song audio is
embedded or imitated here. The one advert is for a fictional product.

Reuses generate-radio-v3.py by import (numpy beds/stings, TTS wrapper,
duration and loudnorm mastering) and the per-speaker scene approach of
generate-radio-v5.py. Speech is synthesised at TTS speed 92 over a low
bed, with the station motif louder at the head and tail of each scene,
then loudness-normalised and mastered at 96k into public/audio/radio/.

Usage: python3 scripts/generate-radio-highlife.py [scene-name ...]
With no arguments every scene is generated; named scenes only are
regenerated when arguments are given (names without the .mp3 suffix).
"""
import concurrent.futures
import importlib.util
import os
import subprocess
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location(
    "radio_v3", os.path.join(HERE, "generate-radio-v3.py"))
v3 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(v3)

TMP = "/tmp/city-radio-highlife"
os.makedirs(TMP, exist_ok=True)
os.makedirs(v3.OUT, exist_ok=True)
v3.TMP = TMP
SR = v3.SR

# Distinct Nigerian voices, all proven clear in the earlier radio sets.
BAYO = v3.M_RICH        # Uncle Bayo, male presenter
NKECHI = v3.F_WARM      # Mama Nkechi, female co-host
ANNOUNCER = v3.M_AD     # station announcer / jingle voice
ADVERT = v3.F_AD        # bright advert announcer
NEWS = v3.F_NEWS        # news reader

# Each scene: output name, bed settings, and (speaker, voice, gap, text)
# lines. Gaps are the silence before each line, in seconds.
SCENES = [
    # ---- The Golden Morning ----
    dict(
        name="show-highlife-golden-morning-opening",
        style="high", bpm=100, root=55, motif=[67, 71, 74, 79],
        intro=2.0, head_vol=0.42, bed_vol=0.06,
        bright_until=0, bright_vol=0.18,
        lines=[
            ("Announcer", ANNOUNCER, 0.00,
             "Highlife Gold, ninety eight point one. The Golden "
             "Morning, with Uncle Bayo and Mama Nkechi. Golden "
             "guitars, warm memories, and music with a story."),
            ("Uncle Bayo", BAYO, 0.30,
             "Good morning, dear listeners. I am Uncle Bayo, and it "
             "is a pleasure to welcome you to The Golden Morning "
             "on Highlife Gold."),
            ("Mama Nkechi", NKECHI, 0.22,
             "And I am Mama Nkechi. Whether you are preparing "
             "breakfast, travelling to work, or sitting quietly with "
             "a cup of tea, we are glad you are with us."),
            ("Uncle Bayo", BAYO, 0.22,
             "This morning, we shall remember the dance halls and "
             "record shops of earlier years, talk about the songs "
             "that stay with us, and hear the news and weather."),
            ("Mama Nkechi", NKECHI, 0.22,
             "We shall also share a song about gratitude and honest "
             "work. So settle in, open the windows to the morning "
             "light, and let the golden guitars begin."),
        ],
    ),
    dict(
        name="show-highlife-golden-morning-memories",
        style="high", bpm=96, root=53, motif=[65, 69, 74, 77],
        intro=1.4, head_vol=0.36, bed_vol=0.05,
        lines=[
            ("Mama Nkechi", NKECHI, 0.00,
             "Let us begin with memories. Uncle Bayo, when you hear "
             "a bright guitar line, where does your mind travel "
             "first?"),
            ("Uncle Bayo", BAYO, 0.22,
             "To the old community hall on Saturday evenings, Mama "
             "Nkechi. The chairs were arranged in neat rows, the "
             "band tuned each instrument with care, and families "
             "arrived in their finest clothes."),
            ("Mama Nkechi", NKECHI, 0.22,
             "I remember the record shop near the railway station. "
             "The owner cleaned every record before he placed it on "
             "the player, and customers listened without rushing one "
             "another."),
            ("Uncle Bayo", BAYO, 0.22,
             "Those places taught us patience. A song was not only "
             "sound. It was a meeting place, a lesson in manners, "
             "and a reason to dress well and greet your neighbours."),
            ("Mama Nkechi", NKECHI, 0.22,
             "The city archive is now collecting photographs and "
             "posters from those years, so younger listeners can see "
             "the halls, the bands, and the audiences who kept the "
             "music alive."),
            ("Uncle Bayo", BAYO, 0.22,
             "If your family has an old photograph at home, please "
             "keep it safe and write the names on the back. One day, "
             "that small picture may help tell the story of this "
             "city."),
            ("Mama Nkechi", NKECHI, 0.22,
             "And later this morning, we shall hear Bless by Dah "
             "Boy, a newer song with an older lesson: give thanks, "
             "work honestly, and remember the people who raised "
             "you."),
        ],
    ),
    dict(
        name="show-highlife-golden-morning-advert",
        style="piano", bpm=104, root=55, motif=[67, 71, 76, 79],
        intro=1.4, head_vol=0.40, bed_vol=0.055,
        bright_until=0, bright_vol=0.14,
        lines=[
            ("Advert announcer", ADVERT, 0.00,
             "When family and friends come to visit, serve Golden "
             "Palm Coconut Biscuits. Each biscuit is crisp, lightly "
             "sweet, and made with the warm taste of coconut. Enjoy "
             "them with tea in the morning or share them after "
             "supper. Golden Palm Coconut Biscuits. A golden taste "
             "for golden company."),
            ("Uncle Bayo", BAYO, 0.30,
             "Mama Nkechi, that advert reminds me of Sunday visits, "
             "when the good biscuits were brought out only after "
             "everyone had greeted properly."),
            ("Mama Nkechi", NKECHI, 0.20,
             "And the children watched the plate very carefully, "
             "Uncle Bayo, hoping for one more biscuit before the "
             "adults finished their tea."),
            ("Uncle Bayo", BAYO, 0.20,
             "Those small kindnesses stay in the memory. A warm "
             "welcome, a clean cup, and something sweet to share can "
             "make a house feel rich."),
        ],
    ),
    dict(
        name="show-highlife-golden-morning-conversation",
        style="high", bpm=94, root=53, motif=[65, 71, 74, 77],
        intro=1.4, head_vol=0.34, bed_vol=0.045,
        lines=[
            ("Uncle Bayo", BAYO, 0.00,
             "Our conversation this morning asks a simple question: "
             "what makes a song last for many years?"),
            ("Mama Nkechi", NKECHI, 0.22,
             "For me, it begins with a melody people can carry "
             "home. If a grandmother, a driver, and a young student "
             "can all hum the tune, the song has found a family."),
            ("Uncle Bayo", BAYO, 0.22,
             "I agree, and I would add respect for the instruments. "
             "In highlife, the guitar does not rush. It answers the "
             "singer, leaves room for the horns, and invites "
             "everyone to dance."),
            ("Mama Nkechi", NKECHI, 0.22,
             "The words matter as well. A lasting song tells the "
             "truth about love, work, gratitude, loss, or hope. It "
             "gives people language for feelings they already "
             "carry."),
            ("Uncle Bayo", BAYO, 0.22,
             "That is why older musicians must teach the younger "
             "ones properly. Talent is a gift, but timing, "
             "listening, and discipline turn talent into craft."),
            ("Mama Nkechi", NKECHI, 0.22,
             "And younger musicians bring fresh energy. When they "
             "honour the foundation and add their own voice, the "
             "music continues to grow instead of standing still."),
            ("Uncle Bayo", BAYO, 0.22,
             "Listeners also have a part to play. Buy a ticket when "
             "you can, request the songs you love, and teach your "
             "children the names of the artists."),
            ("Mama Nkechi", NKECHI, 0.22,
             "A song survives because people keep choosing it. They "
             "play it at weddings, at family gatherings, and on "
             "quiet mornings when they need courage."),
            ("Uncle Bayo", BAYO, 0.22,
             "So our golden rule is this: respect the melody, "
             "respect the story, and respect the people who made "
             "the music."),
            ("Mama Nkechi", NKECHI, 0.22,
             "If we do that, the next generation will not only hear "
             "these songs. They will understand why we loved them."),
        ],
    ),
    dict(
        name="show-highlife-golden-morning-news-weather",
        style="news", bpm=98, root=50, motif=[62, 69, 74],
        intro=1.6, head_vol=0.38, bed_vol=0.04, energy=0.55,
        lines=[
            ("Uncle Bayo", BAYO, 0.00,
             "Now, let us hear the city news and the weather for "
             "today."),
            ("News reader", NEWS, 0.30,
             "Good morning. The city museum will open a new "
             "exhibition this weekend, celebrating local bands, "
             "record shops, and dance halls. Visitors will see "
             "photographs, posters, instruments, and handwritten "
             "songbooks from several generations."),
            ("News reader", NEWS, 0.24,
             "Road workers will inspect the river bridge this "
             "afternoon. One lane will remain open, but drivers "
             "should expect slow movement and follow the directions "
             "of traffic officers."),
            ("News reader", NEWS, 0.24,
             "The public library has added a listening room where "
             "students can study music history and hear restored "
             "recordings with guidance from library staff."),
            ("News reader", NEWS, 0.24,
             "Finally, the community health centre will offer free "
             "blood pressure checks this week, and older residents "
             "are encouraged to attend with a family member or "
             "friend."),
            ("Mama Nkechi", NKECHI, 0.30,
             "Thank you. The weather will be bright and warm this "
             "morning, with a gentle breeze across the city."),
            ("Uncle Bayo", BAYO, 0.22,
             "Clouds may gather later in the afternoon, and a short "
             "shower is possible in a few districts. Please carry "
             "an umbrella if you will be away from home for long."),
            ("Mama Nkechi", NKECHI, 0.22,
             "The evening should be cooler and pleasant. If you are "
             "travelling after sunset, please drive carefully and "
             "allow extra time near the river bridge."),
        ],
    ),
    dict(
        name="show-highlife-golden-morning-music",
        style="high", bpm=100, root=55, motif=[67, 71, 74, 81],
        intro=1.6, head_vol=0.42, bed_vol=0.06,
        lines=[
            ("Mama Nkechi", NKECHI, 0.00,
             "It is time for our featured song on The Golden "
             "Morning."),
            ("Uncle Bayo", BAYO, 0.20,
             "Before we play it, let us talk about why we chose it. "
             "Bless, by Dah Boy, is a song of gratitude. It speaks "
             "about prayer, family, good health, and the dignity of "
             "honest work."),
            ("Mama Nkechi", NKECHI, 0.20,
             "I like the way it honours small beginnings. Many of "
             "us started with very little, but with faith, patience, "
             "and help from others, we built a life step by step."),
            ("Uncle Bayo", BAYO, 0.20,
             "That message belongs on Highlife Gold. Our music has "
             "always reminded people to give thanks, respect their "
             "parents, and keep working with a clean heart."),
            ("Mama Nkechi", NKECHI, 0.20,
             "So, wherever you are this morning, receive this song "
             "as a blessing for your home and your work."),
            ("Uncle Bayo", BAYO, 0.20,
             "Here is Bless, by Dah Boy, on Highlife Gold, ninety "
             "eight point one."),
        ],
    ),
    dict(
        name="show-highlife-golden-morning-shoutouts-signoff",
        style="high", bpm=98, root=53, motif=[65, 69, 74, 79],
        intro=1.4, head_vol=0.36, bed_vol=0.05,
        lines=[
            ("Mama Nkechi", NKECHI, 0.00,
             "Before we close, let us share greetings from some of "
             "our listeners."),
            ("Uncle Bayo", BAYO, 0.22,
             "Mrs Adeyemi sends love to her grandchildren and asks "
             "them to visit this weekend for lunch and old "
             "photographs."),
            ("Mama Nkechi", NKECHI, 0.20,
             "Mr Okafor greets the retired teachers in his "
             "neighbourhood and thanks them for shaping so many "
             "lives with patience."),
            ("Uncle Bayo", BAYO, 0.20,
             "Grace sends a special greeting to her mother, who "
             "taught her to dance in the family sitting room."),
            ("Mama Nkechi", NKECHI, 0.20,
             "And the members of the Harmony Social Club send warm "
             "wishes to everyone celebrating a birthday today."),
            ("Uncle Bayo", BAYO, 0.28,
             "Thank you for spending the morning with us. I am "
             "Uncle Bayo."),
            ("Mama Nkechi", NKECHI, 0.20,
             "And I am Mama Nkechi. Stay with Highlife Gold for "
             "Afternoon Classics, with more golden guitars and your "
             "favourite memories."),
            ("Uncle Bayo", BAYO, 0.20,
             "Until we meet again, be kind, travel safely, and keep "
             "a song in your heart."),
            ("Mama Nkechi", NKECHI, 0.20,
             "Goodbye for now, and have a blessed day."),
        ],
    ),
    # ---- Other dayparts: afternoon, evening, night ----
    dict(
        name="show-highlife-afternoon-classics",
        style="high", bpm=96, root=55, motif=[67, 71, 74, 79],
        intro=1.6, head_vol=0.40, bed_vol=0.055,
        bright_until=0, bright_vol=0.16,
        lines=[
            ("Announcer", ANNOUNCER, 0.00,
             "Highlife Gold, ninety eight point one. Afternoon "
             "Classics, with Uncle Bayo and Mama Nkechi."),
            ("Uncle Bayo", BAYO, 0.30,
             "Good afternoon, dear listeners. The sun is high, "
             "lunch is finished for many of us, and it is time to "
             "slow down with the classics."),
            ("Mama Nkechi", NKECHI, 0.22,
             "Find a cool corner, pour a glass of water, and let "
             "the guitars carry the afternoon. We shall share "
             "memories, requests, and songs that never grow old."),
            ("Uncle Bayo", BAYO, 0.22,
             "This afternoon, we are remembering the tailors, "
             "barbers, teachers, and traders who kept a small radio "
             "playing while they worked."),
            ("Mama Nkechi", NKECHI, 0.22,
             "Their shops were full of music, conversation, and "
             "the smell of fresh cloth, hot food, or polished "
             "leather. A good song made the working day feel "
             "lighter."),
            ("Uncle Bayo", BAYO, 0.22,
             "Later in our music selection, listen for Money by "
             "Dah Boy, a reminder that honest ambition should serve "
             "the family and build a better future."),
            ("Mama Nkechi", NKECHI, 0.22,
             "And we shall also pass a little joy around with Pass "
             "It Round by Not So Really, because an ordinary "
             "afternoon can still hold a beautiful moment."),
            ("Uncle Bayo", BAYO, 0.22,
             "So stay with us through the heat of the day. "
             "Highlife Gold will keep the shade cool and the "
             "memories warm."),
        ],
    ),
    dict(
        name="show-highlife-evening-golden-drive",
        style="high", bpm=94, root=53, motif=[65, 69, 74, 77],
        intro=1.6, head_vol=0.40, bed_vol=0.055,
        bright_until=0, bright_vol=0.16,
        lines=[
            ("Announcer", ANNOUNCER, 0.00,
             "Highlife Gold, ninety eight point one. The Golden "
             "Drive, with Uncle Bayo and Mama Nkechi."),
            ("Uncle Bayo", BAYO, 0.30,
             "Good evening, dear listeners. The working day is "
             "ending, the light is turning gold, and many of you "
             "are travelling home."),
            ("Mama Nkechi", NKECHI, 0.22,
             "Please drive carefully, keep a safe distance, and "
             "give other road users room. There is no prize for "
             "reaching home in a hurry."),
            ("Uncle Bayo", BAYO, 0.22,
             "This evening, we shall ease the journey with warm "
             "guitars, gentle horns, and songs for family supper "
             "and quiet conversation."),
            ("Mama Nkechi", NKECHI, 0.22,
             "Later, Happy Hour by The White will help us leave "
             "the stress of the day behind and remember the value "
             "of peace of mind."),
            ("Uncle Bayo", BAYO, 0.22,
             "If you are on a bus or walking home, we are pleased "
             "to keep you company. If you are already home, put "
             "your feet up and enjoy the music."),
            ("Mama Nkechi", NKECHI, 0.22,
             "Welcome to The Golden Drive. Let us travel home "
             "safely, together."),
        ],
    ),
    dict(
        name="show-highlife-night-memories",
        style="high", bpm=88, root=53, motif=[65, 69, 74, 69],
        intro=1.6, head_vol=0.36, bed_vol=0.045,
        bright_until=0, bright_vol=0.14,
        lines=[
            ("Announcer", ANNOUNCER, 0.00,
             "Highlife Gold, ninety eight point one. Night "
             "Memories, with Uncle Bayo and Mama Nkechi."),
            ("Uncle Bayo", BAYO, 0.30,
             "Good night, dear listeners. The city is quieter now, "
             "the lamps are lit, and the old songs sound even "
             "sweeter."),
            ("Mama Nkechi", NKECHI, 0.22,
             "This is the hour for photographs, letters, and "
             "gentle thoughts of the people who have shaped our "
             "lives."),
            ("Uncle Bayo", BAYO, 0.22,
             "We shall keep the music soft and the conversation "
             "warm, with space to remember parents, old friends, "
             "first dances, and journeys that brought us home."),
            ("Mama Nkechi", NKECHI, 0.22,
             "If you are preparing for bed, we wish you peaceful "
             "rest. If you are working through the night, we are "
             "honoured to keep you company."),
            ("Uncle Bayo", BAYO, 0.22,
             "Later in the night, Bless by Dah Boy will remind us "
             "to give thanks for family, health, and another day "
             "completed."),
            ("Mama Nkechi", NKECHI, 0.22,
             "Stay with Highlife Gold, ninety eight point one, "
             "where the memories are golden and the night is "
             "kind."),
        ],
    ),
    # ---- Presenter song introductions and back-announcements ----
    dict(
        name="intro-highlife-bless",
        style="high", bpm=96, root=55, motif=[67, 71, 74, 79],
        intro=1.2, head_vol=0.36, bed_vol=0.05,
        lines=[
            ("Uncle Bayo", BAYO, 0.00,
             "Mama Nkechi, some songs arrive like a prayer at the "
             "start of work. They remind us to thank God, honour "
             "our family, and begin again with hope."),
            ("Mama Nkechi", NKECHI, 0.22,
             "That is exactly the spirit of our next song. It "
             "celebrates grace, good health, honest effort, and the "
             "small beginnings that grow into a testimony."),
            ("Uncle Bayo", BAYO, 0.22,
             "For every listener building a future step by step, "
             "here is Bless, by Dah Boy, coming up next on Highlife "
             "Gold."),
        ],
    ),
    dict(
        name="back-highlife-bless",
        style="high", bpm=96, root=53, motif=[65, 69, 74, 77],
        intro=1.2, head_vol=0.36, bed_vol=0.05,
        lines=[
            ("Mama Nkechi", NKECHI, 0.00,
             "That was Bless, by Dah Boy. I love its gratitude: "
             "for life, for family, for health, and for the "
             "strength to keep showing up."),
            ("Uncle Bayo", BAYO, 0.22,
             "It also reminds us that success should make us "
             "kinder, not prouder. A blessed person remembers the "
             "hands that helped along the way."),
            ("Mama Nkechi", NKECHI, 0.22,
             "Beautifully said, Uncle Bayo. Stay with us, because "
             "more golden music and warm conversation are coming up "
             "next on Highlife Gold."),
        ],
    ),
    dict(
        name="intro-highlife-pass",
        style="high", bpm=100, root=55, motif=[67, 72, 74, 79],
        intro=1.2, head_vol=0.36, bed_vol=0.05,
        lines=[
            ("Mama Nkechi", NKECHI, 0.00,
             "Uncle Bayo, happiness does not always arrive with a "
             "big celebration. Sometimes it is a shared meal, a "
             "saved seat, or laughter from the next room."),
            ("Uncle Bayo", BAYO, 0.22,
             "And when joy comes to us, we should not lock it "
             "away. We should pass a little hope to family, "
             "friends, and neighbours."),
            ("Mama Nkechi", NKECHI, 0.22,
             "That is the heart of our next song. Here is Pass It "
             "Round, by Not So Really, coming up next on Highlife "
             "Gold."),
        ],
    ),
    dict(
        name="back-highlife-pass",
        style="high", bpm=100, root=53, motif=[65, 69, 72, 77],
        intro=1.2, head_vol=0.36, bed_vol=0.05,
        lines=[
            ("Uncle Bayo", BAYO, 0.00,
             "That was Pass It Round, by Not So Really. It reminds "
             "us that ordinary days can hold extraordinary "
             "kindness."),
            ("Mama Nkechi", NKECHI, 0.22,
             "A helping hand, a kind word, and a little patience "
             "can travel from one person to another and change the "
             "whole street."),
            ("Uncle Bayo", BAYO, 0.22,
             "So keep passing the joy around, dear listeners. More "
             "golden music and friendly conversation are coming up "
             "next on Highlife Gold."),
        ],
    ),
    dict(
        name="intro-highlife-happy",
        style="high", bpm=102, root=55, motif=[67, 71, 76, 79],
        intro=1.2, head_vol=0.36, bed_vol=0.05,
        lines=[
            ("Uncle Bayo", BAYO, 0.00,
             "Mama Nkechi, after a long day, a person needs "
             "permission to rest, smile, and protect a peaceful "
             "mind."),
            ("Mama Nkechi", NKECHI, 0.22,
             "I agree, Uncle Bayo. Good friends, family, music, "
             "and a little dancing can restore the heart better "
             "than worry."),
            ("Uncle Bayo", BAYO, 0.22,
             "Then let us enjoy that feeling together. Here is "
             "Happy Hour, by The White, coming up next on Highlife "
             "Gold."),
        ],
    ),
    dict(
        name="back-highlife-happy",
        style="high", bpm=102, root=53, motif=[65, 69, 74, 79],
        intro=1.2, head_vol=0.36, bed_vol=0.05,
        lines=[
            ("Mama Nkechi", NKECHI, 0.00,
             "That was Happy Hour, by The White. It leaves stress "
             "at the door and invites good people to enjoy the "
             "moment."),
            ("Uncle Bayo", BAYO, 0.22,
             "Life has serious duties, but rest and laughter are "
             "also part of a wise life. We must make room for "
             "both."),
            ("Mama Nkechi", NKECHI, 0.22,
             "Well said. Stay with Highlife Gold, because more "
             "golden guitars and warm company are coming up next."),
        ],
    ),
    # ---- Daypart jingles ----
    dict(
        name="jingle-highlife-afternoon",
        style="high", bpm=100, root=55, motif=[67, 71, 74, 79],
        intro=1.6, head_vol=0.44, bed_vol=0.10,
        bright_until=0, bright_vol=0.22,
        lines=[
            ("Announcer", ANNOUNCER, 0.00,
             "Highlife Gold in the afternoon. Golden guitars, cool "
             "shade, and classics for the heart of the day, on "
             "ninety eight point one."),
            ("Uncle Bayo", BAYO, 0.24,
             "I am Uncle Bayo."),
            ("Mama Nkechi", NKECHI, 0.16,
             "And I am Mama Nkechi. Stay with Highlife Gold."),
        ],
    ),
    dict(
        name="jingle-highlife-evening",
        style="high", bpm=96, root=53, motif=[65, 69, 74, 77],
        intro=1.6, head_vol=0.44, bed_vol=0.10,
        bright_until=0, bright_vol=0.22,
        lines=[
            ("Announcer", ANNOUNCER, 0.00,
             "Highlife Gold in the evening. The Golden Drive home, "
             "with warm music and safe company, on ninety eight "
             "point one."),
            ("Uncle Bayo", BAYO, 0.24,
             "Travel safely, dear listeners."),
            ("Mama Nkechi", NKECHI, 0.16,
             "We shall keep you company all the way home."),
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


def main(argv):
    scenes = SCENES
    if argv:
        wanted = set(argv)
        scenes = [s for s in SCENES if s["name"] in wanted]
        missing = wanted - {s["name"] for s in scenes}
        if missing:
            raise SystemExit(f"unknown scene(s): {', '.join(sorted(missing))}")
    outs = [make_scene(scene) for scene in scenes]
    total = sum(v3.duration(out) for out in outs)
    print(f"done: {len(outs)} scenes, total runtime {total:.1f}s "
          f"({total / 60:.1f} minutes)")


if __name__ == "__main__":
    main(sys.argv[1:])
