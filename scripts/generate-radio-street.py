#!/usr/bin/env python3
"""Street Wave 105.3: the station's own scripted programming.

Full script in docs/radio/street-wave.md, written in clear
standard English throughout. DJ Kolo (male) and Zara (female) host
every show, with a distinct male announcer for the station opening and
the fictional advert, and a distinct female news reader for the news
and traffic. The morning show (Wake Up Wave) is seven
coherent scenes; afternoon requests, evening drive and night shows
match their time of day. The music scene and the presenter intro/back
files only talk about Shem's uploaded real songs (Happy Hour by
The White, Money by Dah Boy, Pass It Round by Not So Really; Bless by
Dah Boy is named as a request choice) -- no song is embedded and no
AI-sung or instrumental substitute is generated, so the game playlist
plays the existing song files around these links.

Reuses the scene approach of generate-radio-v5.py (per-speaker TTS
clips at speed 92 over a low composed bed, station motif louder at the
head and tail, loudnorm mastering at 96k) and the jingle helper and
voices of generate-radio-v3.py, both by import. Outputs land in
public/audio/radio/.
"""
import glob
import importlib.util
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location(
    "radio_v5", os.path.join(HERE, "generate-radio-v5.py"))
v5 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(v5)
v3 = v5.v3

TMP = "/tmp/city-radio-street"
os.makedirs(TMP, exist_ok=True)
os.makedirs(v3.OUT, exist_ok=True)
v5.TMP = TMP
v3.TMP = TMP

# Distinct voices: the two hosts, plus announcer and news reader.
KOLO = v3.M_TRAF        # DJ Kolo, male host
ZARA = v3.F_AD          # Zara, female co-host
ANNOUNCER = v3.M_AD     # station announcer / fictional advert voice
NEWS = v3.F_NEWS        # news and traffic reader

# Each scene: output name, bed settings, and (speaker, voice, gap, text)
# lines. Gaps are the silence before each line, in seconds.
SCENES = [
    # ---- Wake Up Wave (morning) ----
    dict(
        name="show-street-wave-morning-opening",
        style="piano", bpm=116, root=57, motif=[69, 72, 76, 81],
        intro=2.0, head_vol=0.42, bed_vol=0.06,
        bright_until=0, bright_vol=0.18,
        lines=[
            ("Announcer", ANNOUNCER, 0.00,
             "Street Wave, one zero five point three. Wake Up Wave, "
             "with DJ Kolo and Zara. Music, street news, and real "
             "conversation to start your day."),
            ("DJ Kolo", KOLO, 0.30,
             "Good morning, city. I am DJ Kolo, and this is Wake "
             "Up Wave on Street Wave."),
            ("Zara", ZARA, 0.22,
             "And I am Zara. If you are on a bus, at a bus stop, "
             "opening a shop, or getting ready for school, you are in "
             "the right place."),
            ("DJ Kolo", KOLO, 0.22,
             "Today we have our Street Check, a conversation about "
             "young people building skills and small businesses, the "
             "news and traffic, your greetings, and music."),
            ("Zara", ZARA, 0.22,
             "Later this morning we will play Happy Hour by The "
             "White, so stay with us and start the day in a good "
             "mood."),
        ],
    ),
    dict(
        name="show-street-wave-morning-street-check",
        style="piano", bpm=114, root=55, motif=[67, 72, 76, 79],
        intro=1.4, head_vol=0.36, bed_vol=0.055,
        lines=[
            ("Zara", ZARA, 0.00,
             "Time for the Street Check, where we hear what people "
             "are talking about around the city this morning."),
            ("DJ Kolo", KOLO, 0.22,
             "First, a local dance crew will hold an open practice at "
             "the community court this weekend. Young dancers can "
             "join for free and learn from experienced performers."),
            ("Zara", ZARA, 0.22,
             "Artists have also finished a bright new mural near the "
             "main bus stop. It shows students, traders, riders, and "
             "musicians sharing one busy street."),
            ("DJ Kolo", KOLO, 0.22,
             "At the football viewing centre, fans are already "
             "arguing in a friendly way about the weekend matches. "
             "Please remember, support your team, but respect every "
             "other supporter."),
            ("Zara", ZARA, 0.22,
             "And in the barbershops, the big question this week is "
             "which song should open the morning playlist. Many "
             "listeners have asked for Happy Hour by The White, and "
             "we will play it later in this programme."),
        ],
    ),
    dict(
        name="show-street-wave-morning-advert",
        style="piano", bpm=114, root=57, motif=[69, 73, 76, 81],
        intro=1.4, head_vol=0.40, bed_vol=0.055,
        bright_until=0, bright_vol=0.14,
        lines=[
            ("Advert announcer", ANNOUNCER, 0.00,
             "On your feet all day? Try Bounce Step trainers. They "
             "are light, soft inside, and made for long walks, busy "
             "markets, and the journey home. Bounce Step trainers. "
             "Walk far, and stay comfortable."),
            ("DJ Kolo", KOLO, 0.30,
             "Zara, comfortable shoes matter in this city. Some "
             "people walk from the bus stop to work and stand all "
             "day after that."),
            ("Zara", ZARA, 0.20,
             "That is true, Kolo. Good shoes, enough water, and a "
             "short rest when you can take one will help you finish "
             "the day strong."),
        ],
    ),
    dict(
        name="show-street-wave-morning-conversation",
        style="piano", bpm=106, root=53, motif=[65, 69, 72, 77],
        intro=1.4, head_vol=0.34, bed_vol=0.045,
        lines=[
            ("DJ Kolo", KOLO, 0.00,
             "Our main conversation today is about young people who "
             "are building skills, small businesses, and a future "
             "with their own hands."),
            ("Zara", ZARA, 0.22,
             "Every week we meet young tailors, hairdressers, phone "
             "repairers, bakers, designers, and video editors. Many "
             "of them learned by watching, practising, and asking "
             "questions."),
            ("DJ Kolo", KOLO, 0.22,
             "A phone can be more than entertainment. It can hold "
             "your price list, your customer messages, your photos "
             "of finished work, and your records for the week."),
            ("Zara", ZARA, 0.22,
             "But a skill needs patience. Your first customer may "
             "come slowly, and your first design may not be perfect. "
             "Keep learning, and let every job teach you something."),
            ("DJ Kolo", KOLO, 0.22,
             "Money also needs a plan. Save a little from every "
             "payment, know the cost of your materials, and do not "
             "spend business money as if it were personal money."),
            ("Zara", ZARA, 0.22,
             "And please treat customers well. Answer messages "
             "politely, keep your promises, and deliver on time. A "
             "good name can bring you more work than any advert."),
            ("DJ Kolo", KOLO, 0.22,
             "To every young person listening this morning, start "
             "where you are. Learn one skill well, serve people "
             "honestly, and build step by step."),
            ("Zara", ZARA, 0.22,
             "We are proud of you. This city moves because ordinary "
             "people wake up, work hard, and help one another every "
             "day."),
        ],
    ),
    dict(
        name="show-street-wave-morning-news-traffic",
        style="news", bpm=100, root=50, motif=[62, 69, 74],
        intro=1.6, head_vol=0.38, bed_vol=0.04, energy=0.55,
        lines=[
            ("DJ Kolo", KOLO, 0.00,
             "Now let us hear the morning news and traffic."),
            ("News reader", NEWS, 0.30,
             "Good morning. Traffic is moving slowly near the main "
             "junction because of road repairs. Drivers should allow "
             "extra time, keep a safe distance, and follow the "
             "directions of traffic officers."),
            ("News reader", NEWS, 0.24,
             "Buses on the market road are running normally, but the "
             "bus stops are busy. Passengers are advised to arrive "
             "early and keep their bags close in crowded places."),
            ("News reader", NEWS, 0.24,
             "The city youth centre will open a free computer class "
             "for students this month. Places are limited, so "
             "interested students should register at the centre "
             "office."),
            ("News reader", NEWS, 0.24,
             "Finally, health workers remind everyone to drink clean "
             "water during the hot part of the day. That is the news "
             "and traffic this morning."),
            ("Zara", ZARA, 0.30,
             "Thank you. Please travel safely, be patient in "
             "traffic, and look out for children crossing the road "
             "on their way to school."),
        ],
    ),
    dict(
        name="show-street-wave-morning-music",
        style="piano", bpm=116, root=57, motif=[69, 72, 76, 81],
        intro=1.6, head_vol=0.42, bed_vol=0.07,
        lines=[
            ("DJ Kolo", KOLO, 0.00,
             "It is time for music on Wake Up Wave, and this is the "
             "song many of you requested during the Street Check."),
            ("Zara", ZARA, 0.20,
             "Happy Hour by The White is about leaving stress behind "
             "for a while, protecting your peace of mind, and "
             "enjoying good people around you."),
            ("DJ Kolo", KOLO, 0.20,
             "I like that message in the morning, Zara. Work is "
             "important, but a clear mind and a happy heart help us "
             "do that work well."),
            ("Zara", ZARA, 0.20,
             "Exactly. So wherever you are listening, turn it up a "
             "little. Here is Happy Hour, by The White, on Street "
             "Wave."),
        ],
    ),
    dict(
        name="show-street-wave-morning-shoutouts-signoff",
        style="piano", bpm=110, root=55, motif=[67, 72, 76, 79],
        intro=1.4, head_vol=0.36, bed_vol=0.05,
        lines=[
            ("Zara", ZARA, 0.00,
             "Before we close the morning show, here are some "
             "greetings from our listeners."),
            ("DJ Kolo", KOLO, 0.22,
             "Ibrahim greets the riders at the main junction and "
             "thanks them for taking people to work safely every "
             "morning."),
            ("Zara", ZARA, 0.20,
             "Blessing sends love to her classmates and wishes them "
             "success in their examinations this term."),
            ("DJ Kolo", KOLO, 0.20,
             "Mr Ade greets the young barbers on his street and "
             "encourages them to keep learning and keep their shops "
             "clean."),
            ("Zara", ZARA, 0.20,
             "Today will be warm and bright, with a gentle breeze "
             "later. Please drink water, and take care if clouds "
             "bring rain in the afternoon."),
            ("DJ Kolo", KOLO, 0.28,
             "That is the end of Wake Up Wave for today. I am "
             "DJ Kolo."),
            ("Zara", ZARA, 0.20,
             "And I am Zara. Thank you for starting your morning "
             "with us on Street Wave, one zero five point three."),
            ("DJ Kolo", KOLO, 0.20,
             "Stay with the station. This afternoon, the request "
             "line opens, and your favourite songs are coming up "
             "next."),
        ],
    ),
    # ---- Afternoon / evening / night shows ----
    dict(
        name="show-street-afternoon-requests",
        style="piano", bpm=114, root=57, motif=[69, 72, 76, 81],
        intro=1.6, head_vol=0.40, bed_vol=0.06,
        lines=[
            ("DJ Kolo", KOLO, 0.00,
             "Good afternoon, city. DJ Kolo and Zara are back on "
             "Street Wave, and the request line is now open."),
            ("Zara", ZARA, 0.22,
             "The sun is high, lunch is finished for many people, "
             "and students will soon be on their way home. Tell us "
             "which song will carry you through the afternoon."),
            ("DJ Kolo", KOLO, 0.22,
             "You can request Happy Hour by The White if you need "
             "good energy, Money by Dah Boy if you are focused on "
             "your work, Bless by Dah Boy if you are feeling "
             "thankful, or Pass It Round by Not So Really if you "
             "want to share some joy."),
            ("Zara", ZARA, 0.22,
             "Send your name, your area, and the person you want to "
             "greet. We will read as many messages as we can between "
             "the songs."),
            ("DJ Kolo", KOLO, 0.22,
             "If you are working outside this afternoon, please "
             "drink water and rest in the shade when you can."),
            ("Zara", ZARA, 0.22,
             "Your requests are coming up next, right here on "
             "Street Wave, one zero five point three."),
        ],
    ),
    dict(
        name="show-street-evening-drive",
        style="piano", bpm=108, root=53, motif=[65, 69, 72, 77],
        intro=1.6, head_vol=0.38, bed_vol=0.055,
        lines=[
            ("Zara", ZARA, 0.00,
             "Good evening, and welcome to the Evening Drive on "
             "Street Wave. I am Zara."),
            ("DJ Kolo", KOLO, 0.22,
             "And I am DJ Kolo. Work is closing, buses are full, "
             "and many of us are on the road home. We will keep you "
             "company with music and traffic news."),
            ("Zara", ZARA, 0.22,
             "Traffic is slow near the main junction, so please be "
             "patient, keep your distance, and do not rush through "
             "busy crossings."),
            ("DJ Kolo", KOLO, 0.22,
             "This is a good time to slow down and be thankful for "
             "the day. That is why many listeners ask for Bless by "
             "Dah Boy on the journey home."),
            ("Zara", ZARA, 0.22,
             "When you arrive home, greet your family, eat well, "
             "and rest. Tomorrow is another chance to build "
             "something good."),
            ("DJ Kolo", KOLO, 0.22,
             "Stay with us. More music for the drive home is coming "
             "up next on Street Wave."),
        ],
    ),
    dict(
        name="show-street-night-outside",
        style="piano", bpm=102, root=55, motif=[67, 71, 74, 79],
        intro=1.6, head_vol=0.36, bed_vol=0.05,
        lines=[
            ("DJ Kolo", KOLO, 0.00,
             "Good night, city. This is Night Wave on Street Wave, "
             "with DJ Kolo and Zara."),
            ("Zara", ZARA, 0.22,
             "The streets are quieter now, but the city is still "
             "awake. Riders are finishing their last journeys, food "
             "sellers are serving late customers, and friends are "
             "talking under the street lights."),
            ("DJ Kolo", KOLO, 0.22,
             "If you are still outside, please stay in bright "
             "places, travel with people you trust, and let your "
             "family know where you are."),
            ("Zara", ZARA, 0.22,
             "For the night mood, listeners often ask for Pass It "
             "Round by Not So Really, because it reminds us to share "
             "kindness, or Happy Hour by The White, because it helps "
             "us leave the stress of the day behind."),
            ("DJ Kolo", KOLO, 0.22,
             "Thank you for spending your night with us. Rest well, "
             "and wake up ready for a new day."),
            ("Zara", ZARA, 0.22,
             "Good night from Street Wave, one zero five point "
             "three. More music is coming up next."),
        ],
    ),
    # ---- Presenter intro / back-announce links for the real songs ----
    dict(
        name="intro-street-happy",
        style="piano", bpm=116, root=57, motif=[69, 72, 76, 81],
        intro=1.2, head_vol=0.38, bed_vol=0.06,
        lines=[
            ("DJ Kolo", KOLO, 0.00,
             "Zara, some days the work is heavy, the road is busy, "
             "and your mind needs a short rest."),
            ("Zara", ZARA, 0.22,
             "That is when a good song helps, Kolo. Friends, "
             "family, a smile, and a little dancing can protect "
             "your peace of mind."),
            ("DJ Kolo", KOLO, 0.22,
             "This next song carries exactly that feeling, and our "
             "listeners ask for it again and again."),
            ("Zara", ZARA, 0.22,
             "Turn it up wherever you are. Here is Happy Hour, by "
             "The White, on Street Wave."),
        ],
    ),
    dict(
        name="back-street-happy",
        style="piano", bpm=116, root=55, motif=[67, 72, 76, 79],
        intro=1.2, head_vol=0.38, bed_vol=0.06,
        lines=[
            ("Zara", ZARA, 0.00,
             "That was Happy Hour, by The White. No stress for a "
             "while, just good people, good music, and a happy "
             "heart."),
            ("DJ Kolo", KOLO, 0.22,
             "I love that message, Zara. Rest and joy are also part "
             "of a good life, not only work."),
            ("Zara", ZARA, 0.22,
             "Well said. Keep that energy with you today."),
            ("DJ Kolo", KOLO, 0.22,
             "Stay with Street Wave. Your messages and more music "
             "are coming up next."),
        ],
    ),
    dict(
        name="intro-street-money",
        style="piano", bpm=112, root=53, motif=[65, 69, 72, 69],
        intro=1.2, head_vol=0.38, bed_vol=0.06,
        lines=[
            ("DJ Kolo", KOLO, 0.00,
             "Zara, everybody wants money, but honest money usually "
             "comes after learning, patience, and hard work."),
            ("Zara", ZARA, 0.22,
             "That is true. For many people, money means food for "
             "the family, school fees, rent, and a better future "
             "for their children."),
            ("DJ Kolo", KOLO, 0.22,
             "So this one is for everyone trading, studying, "
             "driving, building, and working with focus today."),
            ("Zara", ZARA, 0.22,
             "Here is Money, by Dah Boy, on Street Wave."),
        ],
    ),
    dict(
        name="back-street-money",
        style="piano", bpm=112, root=55, motif=[67, 72, 76, 72],
        intro=1.2, head_vol=0.38, bed_vol=0.06,
        lines=[
            ("Zara", ZARA, 0.00,
             "That was Money, by Dah Boy. It has strong, focused "
             "energy for people who are working toward a better "
             "life."),
            ("DJ Kolo", KOLO, 0.22,
             "And it reminds us to remember the reason for the "
             "work: family, freedom, good service, and a future we "
             "can be proud of."),
            ("Zara", ZARA, 0.22,
             "Work hard, save wisely, and treat people fairly along "
             "the way."),
            ("DJ Kolo", KOLO, 0.22,
             "More music and conversation are coming up next on "
             "Street Wave."),
        ],
    ),
    dict(
        name="intro-street-pass",
        style="piano", bpm=112, root=57, motif=[69, 72, 76, 79],
        intro=1.2, head_vol=0.38, bed_vol=0.06,
        lines=[
            ("DJ Kolo", KOLO, 0.00,
             "Zara, a good day is not only made of big success. It "
             "can be a shared meal, a kind word, or a friend who "
             "saves you a seat."),
            ("Zara", ZARA, 0.22,
             "That is the heart of this next song: ordinary days, "
             "shared joy, and passing a little hope to someone "
             "else."),
            ("DJ Kolo", KOLO, 0.22,
             "If somebody helped you this week, this is your chance "
             "to thank them and help another person in return."),
            ("Zara", ZARA, 0.22,
             "Make a little space and sing along. Here is Pass It "
             "Round, by Not So Really, on Street Wave."),
        ],
    ),
    dict(
        name="back-street-pass",
        style="piano", bpm=112, root=55, motif=[67, 72, 76, 79],
        intro=1.2, head_vol=0.38, bed_vol=0.06,
        lines=[
            ("Zara", ZARA, 0.00,
             "That was Pass It Round, by Not So Really. I love its "
             "reminder that there is joy in the little things we "
             "share."),
            ("DJ Kolo", KOLO, 0.22,
             "And when we have hope, time, or a helping hand to "
             "offer, we pass it round to family, friends, and "
             "neighbours."),
            ("Zara", ZARA, 0.22,
             "Beautifully said, Kolo. A kind street is a strong "
             "street."),
            ("DJ Kolo", KOLO, 0.22,
             "Stay tuned. More music and your greetings are coming "
             "up next on Street Wave."),
        ],
    ),
]

# name, voice, text, style, bpm, root, motif
JINGLES = [
    ("jingle-street-afternoon", ZARA,
     "Street Wave in the afternoon! Your requests, your greetings, "
     "and the songs you love, on one zero five point three!",
     "piano", 116, 57, [69, 72, 76, 81]),
    ("jingle-street-evening", KOLO,
     "Street Wave in the evening! Music and traffic news for the "
     "journey home, on one zero five point three!",
     "piano", 108, 53, [65, 69, 72, 77]),
]


def clean_tmp(name):
    """Drop a scene's intermediate WAVs so /tmp cannot fill up."""
    for path in glob.glob(os.path.join(TMP, name + "*")):
        os.remove(path)


def main():
    # Optional arguments regenerate only the named files, e.g.
    # python3 scripts/generate-radio-street.py intro-street-happy
    only = set(sys.argv[1:])
    outs = []
    for scene in SCENES:
        if only and scene["name"] not in only:
            continue
        outs.append(v5.make_scene(scene))
        clean_tmp(scene["name"])
    for name, voice, text, style, bpm, root, motif in JINGLES:
        if only and name not in only:
            continue
        v3.make_item(name, voice, text, style, bpm, root, motif,
                     min_dur=6.0, max_dur=10.0, bed_vol=0.28,
                     jingle_fx=True)
        clean_tmp(name)
        outs.append(os.path.join(v3.OUT, name + ".mp3"))
    total = sum(v3.duration(out) for out in outs)
    for out in outs:
        print(f"{os.path.basename(out)}: {v3.duration(out):.2f}s, "
              f"{os.path.getsize(out) / 1024:.0f} KiB")
    print(f"done: {len(outs)} files, total runtime {total:.1f}s "
          f"({total / 60:.1f} minutes)")


if __name__ == "__main__":
    main()
