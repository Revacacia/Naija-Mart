#!/usr/bin/env python3
"""City radio v7: 72 short, timeless segments, 24 per station.

Area FM 101.5 (Tobi and Kemi), Highlife Gold 98.1 (Uncle Bayo and
Mama Nkechi) and Street Wave 105.3 (DJ Kolo and Zara) each gain extra
song intros and back-announces for the four uploaded real songs
("Pass It Round" by Not So Really, "Bless" and "Money" by Dah Boy,
"Happy Hour" by The White) plus jingles, fictional adverts, news,
weather, traffic, presenter links, caller and message segments, time
checks, power gist, market and shop life, school, sport and community
items. Clear standard English throughout, no dated references, and no
song audio is embedded or imitated: intro and back-announce segments
only talk around the existing song files, and the manifest records
which song each one attaches to (songKey / linkType).

Same production approach as generate-radio-v5.py by import (Nigerian
TTS voices at speed 92, numpy beds and station motifs, loudnorm
mastering), but speech is mastered at 64k MP3 because these are short
late-streamed links, not initial-load assets. All lines are
synthesised with a small thread pool and per-line retries, then mixed
over a low bed with the station motif at the head and tail.

Outputs land in public/audio/radio/ and a machine-readable manifest
is written to docs/radio/radio-v7-manifest.json for playlist
integration. Existing segment files are reused unless --force is
given or segment keys are named on the command line, e.g.
  python3 scripts/generate-radio-v7.py areaIntroPassV7
"""
import concurrent.futures
import importlib.util
import json
import os
import subprocess
import sys
import time
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
_spec = importlib.util.spec_from_file_location(
    "radio_v5", os.path.join(HERE, "generate-radio-v5.py"))
v5 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(v5)
v3 = v5.v3

TMP = "/tmp/city-radio-v7"
os.makedirs(TMP, exist_ok=True)
os.makedirs(v3.OUT, exist_ok=True)
v5.TMP = TMP
v3.TMP = TMP
SR = v3.SR

VOICES = {
    "TOBI": v3.M_PRES, "KEMI": v3.F_PRES,
    "BAYO": v3.M_RICH, "NKECHI": v3.F_WARM,
    "KOLO": v3.M_TRAF, "ZARA": v3.F_AD,
    "ANNOUNCER_F": v3.F_WARM, "ANNOUNCER_M": v3.M_AD,
    "NEWS": v3.F_NEWS, "AD_F": v3.F_AD, "AD_M": v3.M_AD,
    "CALLER_F": v3.F_NEWS, "CALLER_M": v3.M_TRAF,
}

STATIONS = {
    0: dict(name="Area FM 101.5", style="afro", bpm=112, root=53,
            motif=[65, 69, 72, 76]),
    1: dict(name="Highlife Gold 98.1", style="high", bpm=98, root=55,
            motif=[67, 71, 74, 79]),
    2: dict(name="Street Wave 105.3", style="piano", bpm=114, root=57,
            motif=[69, 72, 76, 81]),
}

ALL = ["all"]
MORN = ["morning"]
AFT = ["afternoon"]
EVE = ["evening"]
NIGHT = ["night"]
MA = ["morning", "afternoon"]
AE = ["afternoon", "evening"]
EN = ["evening", "night"]
ME = ["morning", "evening"]


def seg(key, file, title, kind, channel, dayparts, lines,
        song=None, link=None):
    return dict(key=key, file=file, title=title, kind=kind,
                channel=channel, station=STATIONS[channel]["name"],
                dayparts=dayparts, lines=lines,
                songKey=song, linkType=link)


SEGMENTS = [
    # ================= Area FM 101.5: Tobi and Kemi =================
    seg("areaIntroPassV7", "area-intro-pass-it-round-v7",
        "Area FM — Pass It Round Intro", "song-intro", 0, ALL,
        [("Tobi", "TOBI", "Here is a song about sharing good things with "
          "the people around you."),
         ("Kemi", "KEMI", "Please enjoy Pass It Round by Not So Really, "
          "here on Area FM, one zero one point five.")],
        song="songPass", link="intro"),
    seg("areaBackPassV7", "area-back-pass-it-round-v7",
        "Area FM — Pass It Round Back-Announce", "song-back", 0, ALL,
        [("Kemi", "KEMI", "That was Pass It Round by Not So Really."),
         ("Tobi", "TOBI", "A good reminder that kindness travels from "
          "person to person. Thank you for listening to Area FM.")],
        song="songPass", link="back"),
    seg("areaIntroBlessV7", "area-intro-bless-v7",
        "Area FM — Bless Intro", "song-intro", 0, ALL,
        [("Kemi", "KEMI", "This next song is for everyone who is working "
          "hard and giving thanks for small progress."),
         ("Tobi", "TOBI", "Here is Bless by Dah Boy, on Area FM.")],
        song="songBless", link="intro"),
    seg("areaBackBlessV7", "area-back-bless-v7",
        "Area FM — Bless Back-Announce", "song-back", 0, ALL,
        [("Tobi", "TOBI", "You have been listening to Bless by Dah Boy."),
         ("Kemi", "KEMI", "Wherever you are working today, we wish you "
          "strength, patience, and a reason to smile.")],
        song="songBless", link="back"),
    seg("areaIntroMoneyV7", "area-intro-money-v7",
        "Area FM — Money Intro", "song-intro", 0, ALL,
        [("Tobi", "TOBI", "For the shop owners, the traders, and everyone "
          "counting the day with care, this one is for you."),
         ("Kemi", "KEMI", "Here is Money by Dah Boy, on Area FM, one zero "
          "one point five.")],
        song="songMoney", link="intro"),
    seg("areaBackMoneyV7", "area-back-money-v7",
        "Area FM — Money Back-Announce", "song-back", 0, ALL,
        [("Kemi", "KEMI", "That was Money by Dah Boy."),
         ("Tobi", "TOBI", "Keep your records clear, treat your customers "
          "well, and stay with us for more music on Area FM.")],
        song="songMoney", link="back"),
    seg("areaIntroHappyV7", "area-intro-happy-hour-v7",
        "Area FM — Happy Hour Intro", "song-intro", 0, ALL,
        [("Kemi", "KEMI", "It is time to lift the mood a little. Put a "
          "smile on your face and move with the music."),
         ("Tobi", "TOBI", "Here is Happy Hour by The White, on Area FM.")],
        song="songHappy", link="intro"),
    seg("areaBackHappyV7", "area-back-happy-hour-v7",
        "Area FM — Happy Hour Back-Announce", "song-back", 0, ALL,
        [("Tobi", "TOBI", "That was Happy Hour by The White."),
         ("Kemi", "KEMI", "We hope it gave you a little energy. More "
          "music and friendly conversation are coming up on Area FM.")],
        song="songHappy", link="back"),
    seg("areaJingleCityV7", "area-jingle-city-day-v7",
        "Area FM — City Day Jingle", "jingle", 0, MA,
        [("Announcer", "ANNOUNCER_F", "Area FM, one zero one point five! "
          "Music, market news, and the voices of your city, all through "
          "the day.")]),
    seg("areaJingleNightV7", "area-jingle-gentle-night-v7",
        "Area FM — Gentle Night Jingle", "jingle", 0, EN,
        [("Announcer", "ANNOUNCER_F", "Area FM at night. Soft music and "
          "friendly voices to keep you company, on one zero one point "
          "five.")]),
    seg("areaAdvertSpiceV7", "area-advert-pepper-pot-v7",
        "Area FM — Pepper Pot Spice Advert", "advert", 0, ALL,
        [("Advert announcer", "AD_F", "Pepper Pot Spice Mix! One spoon "
          "brings warmth and rich flavour to soup, rice, and grilled "
          "meat. Pepper Pot Spice Mix. Cook with confidence, and serve "
          "with pride.")]),
    seg("areaAdvertUmbrellaV7", "area-advert-coolshade-v7",
        "Area FM — CoolShade Umbrella Advert", "advert", 0, ALL,
        [("Advert announcer", "AD_M", "Rain or sunshine, carry a "
          "CoolShade umbrella. It opens quickly, folds neatly, and keeps "
          "you comfortable on the road. CoolShade. Ready for every "
          "weather.")]),
    seg("areaNewsV7", "area-news-crossing-guards-v7",
        "Area FM — City News: Crossing Guards", "news", 0, MA,
        [("News reader", "NEWS", "City news. Crossing guards will help "
          "children cross safely near busy schools during the morning "
          "and afternoon. Drivers are asked to slow down near school "
          "gates and to watch for young pedestrians."),
         ("Kemi", "KEMI", "Please take extra care near schools, and "
          "allow children enough time to cross the road.")]),
    seg("areaWeatherV7", "area-weather-afternoon-clouds-v7",
        "Area FM — Weather: Afternoon Clouds", "weather", 0, MA,
        [("Tobi", "TOBI", "Here is the weather. The day will be warm, "
          "with clouds gathering later and a chance of light rain in "
          "some areas."),
         ("Kemi", "KEMI", "Keep an umbrella nearby, protect goods "
          "displayed outside, and drive carefully if the roads become "
          "wet.")]),
    seg("areaTrafficV7", "area-traffic-market-road-v7",
        "Area FM — Traffic: Market Road", "traffic", 0, ME,
        [("Kemi", "KEMI", "Traffic is moving slowly along the market "
          "road, and buses are stopping often near the main bus stop."),
         ("Tobi", "TOBI", "Please be patient, keep the walkways clear, "
          "and allow extra time for your journey.")]),
    seg("areaLinkShopMorningV7", "area-link-shop-morning-v7",
        "Area FM — Opening the Shop Link", "presenter-link", 0, MORN,
        [("Tobi", "TOBI", "Good morning to everyone opening a shop, "
          "sweeping the front step, and arranging goods on the shelf."),
         ("Kemi", "KEMI", "A clean shop and a friendly greeting can "
          "make a customer feel welcome. We wish you a busy and honest "
          "day of trade.")]),
    seg("areaLinkEveningHomeV7", "area-link-evening-home-v7",
        "Area FM — Evening Journey Home Link", "presenter-link", 0, EVE,
        [("Kemi", "KEMI", "As the evening comes, many of us are closing "
          "the shop, counting the day, and travelling home."),
         ("Tobi", "TOBI", "Travel safely, greet your family warmly, and "
          "rest well. Area FM will keep you company on the way.")]),
    seg("areaCallerTraderV7", "area-caller-trader-v7",
        "Area FM — Caller: Market Trader", "caller", 0, MA,
        [("Tobi", "TOBI", "We have a caller from the market. Please "
          "tell us your name and your message."),
         ("Caller", "CALLER_F", "Good day, Tobi and Kemi. I sell "
          "vegetables, and my message is simple. Give correct change, "
          "smile at your customers, and they will come back.")]),
    seg("areaTimeMorningV7", "area-time-check-morning-v7",
        "Area FM — Morning Time Check", "time-check", 0, MORN,
        [("Kemi", "KEMI", "It is morning in the city. Children are on "
          "their way to school, buses are filling, and shops are "
          "opening."),
         ("Tobi", "TOBI", "Wherever you are going, please leave in good "
          "time and travel safely with Area FM.")]),
    seg("areaPowerV7", "area-power-nepa-gist-v7",
        "Area FM — Power and Generator Gist", "power", 0, ALL,
        [("Tobi", "TOBI", "When the power goes off, please keep fridge "
          "doors closed, charge your phone when you can, and use a lamp "
          "with care."),
         ("Kemi", "KEMI", "If you use a generator, keep it outside in "
          "fresh air, away from windows, and be kind to neighbours who "
          "are trying to rest.")]),
    seg("areaMarketV7", "area-market-prices-gist-v7",
        "Area FM — Market Prices Gist", "market", 0, MA,
        [("Kemi", "KEMI", "Market prices can move from day to day, so it "
          "helps to walk around, compare stalls, and ask questions "
          "politely."),
         ("Tobi", "TOBI", "Buy what you need, support honest traders, "
          "and remember that a fair price keeps both sides happy.")]),
    seg("areaCommunityV7", "area-community-cleanup-v7",
        "Area FM — Community Clean-Up", "community", 0, MA,
        [("Tobi", "TOBI", "Neighbours are working together to sweep the "
          "street, clear the gutters, and plant flowers near the "
          "community hall."),
         ("Kemi", "KEMI", "Small efforts by many hands can make a whole "
          "street look bright. Thank you to everyone who helps.")]),
    seg("areaSchoolV7", "area-school-reading-v7",
        "Area FM — School Reading Message", "school", 0, AE,
        [("Kemi", "KEMI", "A message for students. Read a little every "
          "day, finish your homework early, and ask your teacher when "
          "you do not understand."),
         ("Tobi", "TOBI", "And parents, please encourage your children "
          "and praise their effort. Learning grows with patience.")]),
    seg("areaSportV7", "area-sport-viewing-centre-v7",
        "Area FM — Sport: Viewing Centre", "sport", 0, AE,
        [("Tobi", "TOBI", "At the viewing centre, supporters are "
          "debating the weekend matches in a friendly way."),
         ("Kemi", "KEMI", "Cheer for your team, respect other "
          "supporters, and remember that good sport brings people "
          "together.")]),

    # ============ Highlife Gold 98.1: Uncle Bayo, Mama Nkechi ============
    seg("highlifeIntroPassV7", "highlife-intro-pass-it-round-v7",
        "Highlife Gold — Pass It Round Intro", "song-intro", 1, ALL,
        [("Uncle Bayo", "BAYO", "Dear listeners, here is a song with a "
          "kind heart, about passing good things from hand to hand."),
         ("Mama Nkechi", "NKECHI", "Please enjoy Pass It Round by Not So "
          "Really, here on Highlife Gold, ninety eight point one.")],
        song="songPass", link="intro"),
    seg("highlifeBackPassV7", "highlife-back-pass-it-round-v7",
        "Highlife Gold — Pass It Round Back-Announce", "song-back", 1, ALL,
        [("Mama Nkechi", "NKECHI", "That was Pass It Round by Not So "
          "Really."),
         ("Uncle Bayo", "BAYO", "A gentle lesson for every home. Share "
          "what you can, and the whole street will feel richer.")],
        song="songPass", link="back"),
    seg("highlifeIntroBlessV7", "highlife-intro-bless-v7",
        "Highlife Gold — Bless Intro", "song-intro", 1, ALL,
        [("Mama Nkechi", "NKECHI", "This song speaks of gratitude, "
          "honest work, and remembering the people who raised us."),
         ("Uncle Bayo", "BAYO", "Here is Bless by Dah Boy, on Highlife "
          "Gold.")],
        song="songBless", link="intro"),
    seg("highlifeBackBlessV7", "highlife-back-bless-v7",
        "Highlife Gold — Bless Back-Announce", "song-back", 1, ALL,
        [("Uncle Bayo", "BAYO", "You have been listening to Bless by Dah "
          "Boy."),
         ("Mama Nkechi", "NKECHI", "May your home be peaceful, and may "
          "your work bring you quiet joy.")],
        song="songBless", link="back"),
    seg("highlifeIntroMoneyV7", "highlife-intro-money-v7",
        "Highlife Gold — Money Intro", "song-intro", 1, ALL,
        [("Uncle Bayo", "BAYO", "Money matters in every home, but wisdom "
          "matters even more. Listen to the words of this song."),
         ("Mama Nkechi", "NKECHI", "Here is Money by Dah Boy, on "
          "Highlife Gold, ninety eight point one.")],
        song="songMoney", link="intro"),
    seg("highlifeBackMoneyV7", "highlife-back-money-v7",
        "Highlife Gold — Money Back-Announce", "song-back", 1, ALL,
        [("Mama Nkechi", "NKECHI", "That was Money by Dah Boy."),
         ("Uncle Bayo", "BAYO", "Spend with care, save a little when you "
          "can, and keep family at the centre of every plan.")],
        song="songMoney", link="back"),
    seg("highlifeIntroHappyV7", "highlife-intro-happy-hour-v7",
        "Highlife Gold — Happy Hour Intro", "song-intro", 1, ALL,
        [("Mama Nkechi", "NKECHI", "Now a bright song to lift the "
          "spirits and bring a smile to the room."),
         ("Uncle Bayo", "BAYO", "Here is Happy Hour by The White, on "
          "Highlife Gold.")],
        song="songHappy", link="intro"),
    seg("highlifeBackHappyV7", "highlife-back-happy-hour-v7",
        "Highlife Gold — Happy Hour Back-Announce", "song-back", 1, ALL,
        [("Uncle Bayo", "BAYO", "That was Happy Hour by The White."),
         ("Mama Nkechi", "NKECHI", "We hope your heart feels lighter. "
          "Stay with us for more golden music and warm conversation.")],
        song="songHappy", link="back"),
    seg("highlifeJingleAfternoonV7", "highlife-jingle-golden-afternoon-v7",
        "Highlife Gold — Golden Afternoon Jingle", "jingle", 1, AFT,
        [("Announcer", "ANNOUNCER_M", "Highlife Gold in the afternoon. "
          "Golden guitars, warm memories, and music with a story, on "
          "ninety eight point one.")]),
    seg("highlifeJingleEveningV7", "highlife-jingle-evening-memories-v7",
        "Highlife Gold — Evening Memories Jingle", "jingle", 1, EN,
        [("Announcer", "ANNOUNCER_M", "Highlife Gold in the evening. "
          "Gentle music for quiet rooms and grateful hearts, on ninety "
          "eight point one.")]),
    seg("highlifeAdvertChinChinV7", "highlife-advert-coconut-bay-v7",
        "Highlife Gold — Coconut Bay Chin Chin Advert", "advert", 1, ALL,
        [("Advert announcer", "AD_F", "Coconut Bay Chin Chin! Crisp, "
          "golden, and lightly sweet, perfect with tea when family "
          "comes to visit. Coconut Bay Chin Chin. Share the taste of "
          "home.")]),
    seg("highlifeAdvertFabricV7", "highlife-advert-rainbow-ankara-v7",
        "Highlife Gold — Rainbow Ankara Advert", "advert", 1, ALL,
        [("Advert announcer", "AD_M", "Rainbow Ankara Fabrics! Bright "
          "colours and strong cloth for celebrations, church, and "
          "everyday elegance. Visit Rainbow Ankara, and dress with "
          "pride.")]),
    seg("highlifeNewsV7", "highlife-news-community-hall-v7",
        "Highlife Gold — City News: Community Hall", "news", 1, MA,
        [("News reader", "NEWS", "City news. Workers are repairing the "
          "roof and chairs at the community hall so that meetings, "
          "classes, and celebrations can continue in comfort."),
         ("Mama Nkechi", "NKECHI", "A well-kept hall serves the whole "
          "neighbourhood. Thank you to everyone doing the work.")]),
    seg("highlifeWeatherV7", "highlife-weather-garden-breeze-v7",
        "Highlife Gold — Weather: Garden Breeze", "weather", 1, MA,
        [("Uncle Bayo", "BAYO", "The weather will be warm and bright, "
          "with a gentle breeze later in the day."),
         ("Mama Nkechi", "NKECHI", "Water your garden plants early, "
          "rest in the shade at midday, and drink enough water.")]),
    seg("highlifeTrafficV7", "highlife-traffic-patience-v7",
        "Highlife Gold — Traffic: Patience on the Road", "traffic", 1, ME,
        [("Mama Nkechi", "NKECHI", "Traffic is slow near the market, and "
          "many older passengers are waiting at the bus stop."),
         ("Uncle Bayo", "BAYO", "Drivers, please be patient, and offer a "
          "seat to an older person when you can.")]),
    seg("highlifeLinkRecordsV7", "highlife-link-record-shop-v7",
        "Highlife Gold — Record Shop Memories Link", "presenter-link", 1,
        AFT,
        [("Uncle Bayo", "BAYO", "I still remember the record shop where "
          "customers listened quietly and chose their music with care."),
         ("Mama Nkechi", "NKECHI", "Those shops taught us patience. A "
          "good song deserves time, just like a good friendship.")]),
    seg("highlifeLinkTeaV7", "highlife-link-evening-tea-v7",
        "Highlife Gold — Evening Tea Link", "presenter-link", 1, EVE,
        [("Mama Nkechi", "NKECHI", "Evening is a good time for tea, a "
          "quiet chair, and a call to an old friend."),
         ("Uncle Bayo", "BAYO", "Keep the music soft, the conversation "
          "warm, and the heart grateful. You are listening to Highlife "
          "Gold.")]),
    seg("highlifeMessageTeacherV7", "highlife-message-thank-teacher-v7",
        "Highlife Gold — Listener Message: Thank a Teacher", "caller", 1,
        MA,
        [("Mama Nkechi", "NKECHI", "A listener has sent us a kind "
          "message for a former teacher."),
         ("Caller", "CALLER_M", "Good day, Uncle Bayo and Mama Nkechi. I "
          "thank my old teacher for believing in me. Because of her, I "
          "learned to read with confidence.")]),
    seg("highlifeTimeAfternoonV7", "highlife-time-check-afternoon-v7",
        "Highlife Gold — Afternoon Time Check", "time-check", 1, AFT,
        [("Uncle Bayo", "BAYO", "It is afternoon in the city. Shops are "
          "busy, children are returning from school, and the sun is "
          "still warm."),
         ("Mama Nkechi", "NKECHI", "Take a short rest if you can, and "
          "let Highlife Gold keep you company.")]),
    seg("highlifePowerV7", "highlife-power-lamp-gist-v7",
        "Highlife Gold — Power and Lamp Gist", "power", 1, ALL,
        [("Mama Nkechi", "NKECHI", "When the light goes off, keep a "
          "torch or lamp where you can find it easily, and check on "
          "older neighbours."),
         ("Uncle Bayo", "BAYO", "Keep your radio close, save phone "
          "battery, and remember that calm voices help the whole house.")]),
    seg("highlifeMarketV7", "highlife-market-basket-v7",
        "Highlife Gold — Market Basket Gist", "market", 1, MA,
        [("Uncle Bayo", "BAYO", "At the market, greet the traders warmly "
          "and choose fresh food with care for your family."),
         ("Mama Nkechi", "NKECHI", "Carry a strong basket, compare "
          "prices politely, and thank the people who serve you.")]),
    seg("highlifeCommunityV7", "highlife-community-storytelling-v7",
        "Highlife Gold — Community Storytelling", "community", 1, AE,
        [("Mama Nkechi", "NKECHI", "Elders in the neighbourhood are "
          "sharing stories with young people at the community hall."),
         ("Uncle Bayo", "BAYO", "When the young listen to the old, the "
          "city remembers where it came from.")]),
    seg("highlifeSchoolV7", "highlife-school-grandchildren-v7",
        "Highlife Gold — School: Reading with Grandchildren", "school", 1,
        AE,
        [("Uncle Bayo", "BAYO", "Grandparents, reading aloud with your "
          "grandchildren is a gift that costs nothing and lasts for "
          "years."),
         ("Mama Nkechi", "NKECHI", "Ask them questions about the story, "
          "praise their effort, and enjoy the time together.")]),
    seg("highlifeSportV7", "highlife-sport-walking-group-v7",
        "Highlife Gold — Sport: Morning Walking Group", "sport", 1, MORN,
        [("Mama Nkechi", "NKECHI", "The neighbourhood walking group "
          "meets in the cool of the morning for gentle exercise and "
          "good conversation."),
         ("Uncle Bayo", "BAYO", "Walk at a comfortable pace, wear good "
          "shoes, and look after one another along the way.")]),

    # ============ Street Wave 105.3: DJ Kolo and Zara ============
    seg("streetIntroPassV7", "street-intro-pass-it-round-v7",
        "Street Wave — Pass It Round Intro", "song-intro", 2, ALL,
        [("DJ Kolo", "KOLO", "City, this song is about looking out for "
          "your people and sharing the good things."),
         ("Zara", "ZARA", "Here is Pass It Round by Not So Really, on "
          "Street Wave, one zero five point three.")],
        song="songPass", link="intro"),
    seg("streetBackPassV7", "street-back-pass-it-round-v7",
        "Street Wave — Pass It Round Back-Announce", "song-back", 2, ALL,
        [("Zara", "ZARA", "That was Pass It Round by Not So Really."),
         ("DJ Kolo", "KOLO", "Pass the kindness round your street today. "
          "Stay locked to Street Wave.")],
        song="songPass", link="back"),
    seg("streetIntroBlessV7", "street-intro-bless-v7",
        "Street Wave — Bless Intro", "song-intro", 2, ALL,
        [("Zara", "ZARA", "For everyone hustling with a clean heart and "
          "giving thanks for every small win, this is yours."),
         ("DJ Kolo", "KOLO", "Here is Bless by Dah Boy, on Street "
          "Wave.")],
        song="songBless", link="intro"),
    seg("streetBackBlessV7", "street-back-bless-v7",
        "Street Wave — Bless Back-Announce", "song-back", 2, ALL,
        [("DJ Kolo", "KOLO", "You just heard Bless by Dah Boy."),
         ("Zara", "ZARA", "Keep working, keep believing, and keep it "
          "locked to Street Wave, one zero five point three.")],
        song="songBless", link="back"),
    seg("streetIntroMoneyV7", "street-intro-money-v7",
        "Street Wave — Money Intro", "song-intro", 2, ALL,
        [("DJ Kolo", "KOLO", "Barbers, tailors, riders, traders, this "
          "song understands the daily hustle."),
         ("Zara", "ZARA", "Here is Money by Dah Boy, on Street Wave.")],
        song="songMoney", link="intro"),
    seg("streetBackMoneyV7", "street-back-money-v7",
        "Street Wave — Money Back-Announce", "song-back", 2, ALL,
        [("Zara", "ZARA", "That was Money by Dah Boy."),
         ("DJ Kolo", "KOLO", "Chase the goal, respect the process, and "
          "stay with us for more music on Street Wave.")],
        song="songMoney", link="back"),
    seg("streetIntroHappyV7", "street-intro-happy-hour-v7",
        "Street Wave — Happy Hour Intro", "song-intro", 2, ALL,
        [("Zara", "ZARA", "Turn the volume up a little. It is time for "
          "a song that lifts the whole street."),
         ("DJ Kolo", "KOLO", "Here is Happy Hour by The White, on Street "
          "Wave, one zero five point three.")],
        song="songHappy", link="intro"),
    seg("streetBackHappyV7", "street-back-happy-hour-v7",
        "Street Wave — Happy Hour Back-Announce", "song-back", 2, ALL,
        [("DJ Kolo", "KOLO", "That was Happy Hour by The White."),
         ("Zara", "ZARA", "The energy is up and the music keeps coming. "
          "Stay locked to Street Wave.")],
        song="songHappy", link="back"),
    seg("streetJingleAfternoonV7", "street-jingle-afternoon-requests-v7",
        "Street Wave — Afternoon Requests Jingle", "jingle", 2, AFT,
        [("Announcer", "ANNOUNCER_M", "Street Wave in the afternoon! Your "
          "requests, your shout-outs, and your music, on one zero five "
          "point three!")]),
    seg("streetJingleEveningV7", "street-jingle-evening-drive-v7",
        "Street Wave — Evening Drive Jingle", "jingle", 2, EVE,
        [("Announcer", "ANNOUNCER_M", "Street Wave Evening Drive! We "
          "ride home with you through the city lights, on one zero five "
          "point three!")]),
    seg("streetAdvertClippersV7", "street-advert-freshfade-v7",
        "Street Wave — FreshFade Clippers Advert", "advert", 2, ALL,
        [("Advert announcer", "AD_M", "FreshFade clippers! Sharp, "
          "steady, and gentle on the skin, for a clean cut every time. "
          "FreshFade. Look sharp, feel confident.")]),
    seg("streetAdvertPhoneV7", "street-advert-quickfix-v7",
        "Street Wave — QuickFix Phone Advert", "advert", 2, ALL,
        [("Advert announcer", "AD_F", "Cracked phone screen? QuickFix "
          "repairs screens, batteries, and charging ports while you "
          "wait. QuickFix. Your phone, working again.")]),
    seg("streetNewsV7", "street-news-coding-club-v7",
        "Street Wave — City News: Coding Club", "news", 2, MA,
        [("News reader", "NEWS", "City news. A free coding club for "
          "young people will meet at the central library, where "
          "students can learn computer skills and build small "
          "projects together."),
         ("Zara", "ZARA", "Bring a notebook, bring your questions, and "
          "come ready to learn with other young builders.")]),
    seg("streetWeatherV7", "street-weather-hot-afternoon-v7",
        "Street Wave — Weather: Hot Afternoon", "weather", 2, MA,
        [("DJ Kolo", "KOLO", "The afternoon will be hot and bright, with "
          "clouds building later in the day."),
         ("Zara", "ZARA", "Drink water, find shade when you can, and "
          "keep an umbrella close in case rain arrives.")]),
    seg("streetTrafficV7", "street-traffic-junction-v7",
        "Street Wave — Traffic: Busy Junction", "traffic", 2, ME,
        [("Zara", "ZARA", "Traffic is heavy at the main junction, and "
          "riders are moving slowly between the buses."),
         ("DJ Kolo", "KOLO", "Riders and drivers, please be patient, "
          "watch for pedestrians, and keep everyone safe.")]),
    seg("streetLinkBarbershopV7", "street-link-barbershop-v7",
        "Street Wave — Barbershop Link", "presenter-link", 2, AFT,
        [("DJ Kolo", "KOLO", "In the barbershops this afternoon, the "
          "debate is friendly and the music is loud."),
         ("Zara", "ZARA", "Tell us which song your barber plays most, "
          "and we may shout out your street on Street Wave.")]),
    seg("streetLinkNightV7", "street-link-city-night-v7",
        "Street Wave — City Night Link", "presenter-link", 2, NIGHT,
        [("Zara", "ZARA", "The stalls are closing, the street lights are "
          "on, and the city is settling down for the night."),
         ("DJ Kolo", "KOLO", "Wherever you are, travel safely and keep "
          "Street Wave with you until you reach home.")]),
    seg("streetCallerTailorV7", "street-caller-tailor-v7",
        "Street Wave — Caller: Young Tailor", "caller", 2, MA,
        [("Zara", "ZARA", "We have a caller who runs a small tailoring "
          "shop. Please share your message with the city."),
         ("Caller", "CALLER_F", "Good day, Kolo and Zara. My message to "
          "young people is this. Learn a skill, practise every day, and "
          "your hands will open doors for you.")]),
    seg("streetTimeEveningV7", "street-time-check-evening-v7",
        "Street Wave — Evening Time Check", "time-check", 2, EVE,
        [("DJ Kolo", "KOLO", "It is evening in the city. Buses are full, "
          "shops are closing, and everyone is heading home."),
         ("Zara", "ZARA", "Keep your change ready, hold your bag "
          "carefully, and ride home with Street Wave.")]),
    seg("streetPowerV7", "street-power-charge-up-v7",
        "Street Wave — Power and Charging Gist", "power", 2, ALL,
        [("Zara", "ZARA", "When the power goes off, save your phone "
          "battery, use a small lamp, and check on your neighbours."),
         ("DJ Kolo", "KOLO", "And if a generator is running late, "
          "remember that people nearby are trying to sleep. Be "
          "considerate.")]),
    seg("streetTransportV7", "street-transport-bus-queue-v7",
        "Street Wave — Transport: Bus Queue", "transport", 2, ME,
        [("DJ Kolo", "KOLO", "At the bus stop, please queue in order, "
          "let older passengers board safely, and keep your fare "
          "ready."),
         ("Zara", "ZARA", "A little patience at the bus stop makes the "
          "journey easier for everyone.")]),
    seg("streetCommunityV7", "street-community-court-v7",
        "Street Wave — Community Court Clean-Up", "community", 2, MA,
        [("Zara", "ZARA", "Young people are cleaning the community court "
          "and repainting the lines for games and dance practice."),
         ("DJ Kolo", "KOLO", "When we care for shared spaces, the whole "
          "street wins. Thank you to everyone helping.")]),
    seg("streetSchoolV7", "street-school-study-group-v7",
        "Street Wave — School: Study Group", "school", 2, AE,
        [("DJ Kolo", "KOLO", "Students, a small study group can help you "
          "understand hard topics and stay focused before examinations."),
         ("Zara", "ZARA", "Teach one another, rest your mind, and "
          "believe in the work you have done.")]),
    seg("streetSportV7", "street-sport-street-football-v7",
        "Street Wave — Sport: Street Football", "sport", 2, AE,
        [("Zara", "ZARA", "Street football brings neighbours together, "
          "with friendly rivalry and plenty of laughter."),
         ("DJ Kolo", "KOLO", "Play hard, play fair, and shake hands when "
          "the game is done. That is the Street Wave way.")]),
]

# Existing files renamed or regenerated for timeless wording before
# this set was added (see docs/radio/radio-v7-manifest.json).
RENAMED_EXISTING = [
    ("show-morning-cruise-001-opening", "show-morning-cruise-opening"),
    ("show-morning-cruise-001-gist", "show-morning-cruise-gist"),
    ("show-morning-cruise-001-advert", "show-morning-cruise-advert"),
    ("show-morning-cruise-001-conversation",
     "show-morning-cruise-conversation"),
    ("show-morning-cruise-001-news", "show-morning-cruise-news"),
    ("show-morning-cruise-001-music", "show-morning-cruise-music"),
    ("show-morning-cruise-001-shoutouts", "show-morning-cruise-shoutouts"),
    ("show-morning-cruise-001-weather-signoff",
     "show-morning-cruise-weather-signoff"),
]
REGENERATED_EXISTING = [
    dict(oldFile="show-morning-cruise-001-opening",
         newFile="show-morning-cruise-opening", channel=0,
         station=STATIONS[0]["name"],
         reason="timeless welcome wording; renamed with the cruise set"),
    dict(oldFile="show-morning-cruise-001-weather-signoff",
         newFile="show-morning-cruise-weather-signoff", channel=0,
         station=STATIONS[0]["name"],
         reason="timeless sign-off wording; renamed with the cruise set"),
    dict(oldFile="show-street-wave-morning-opening",
         newFile="show-street-wave-morning-opening", channel=2,
         station=STATIONS[2]["name"],
         reason="timeless welcome wording"),
    dict(oldFile="show-street-wave-morning-shoutouts-signoff",
         newFile="show-street-wave-morning-shoutouts-signoff", channel=2,
         station=STATIONS[2]["name"],
         reason="timeless sign-off wording"),
    dict(oldFile="show-highlife-golden-morning-opening",
         newFile="show-highlife-golden-morning-opening", channel=1,
         station=STATIONS[1]["name"],
         reason="timeless welcome wording"),
]
# Library totals audited before the rename/regeneration and this set.
BEFORE = dict(files=101, durationSec=3598.97, minutes=59.98,
              bytes=45993442)

RETRIES = []
FAILURES = []


def tts_with_retry(text, voice, out, label):
    last = None
    for attempt in range(1, 4):
        try:
            v3.tts(text, voice, out)
            if attempt > 1:
                RETRIES.append(dict(label=label, attempts=attempt))
            return
        except Exception as exc:  # subprocess failure, empty output, ...
            last = exc
            time.sleep(2 * attempt)
    FAILURES.append(dict(label=label, error=str(last)))
    raise RuntimeError(f"TTS failed for {label}: {last}")


def make_segment(segment, raw_paths):
    name = segment["file"]
    station = STATIONS[segment["channel"]]
    parts = []
    for i, (speaker, _voice, _text) in enumerate(segment["lines"]):
        if i:
            parts.append(np.zeros(int(0.22 * SR)))
        parts.append(v5.clip_pcm(raw_paths[i]))
    voice_pcm = np.concatenate(parts)
    voice_dur = len(voice_pcm) / SR

    voice_wav = os.path.join(TMP, name + "-voice.wav")
    with wave.open(voice_wav, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        stereo = np.repeat(np.clip(voice_pcm, -1, 1)[:, None], 2, axis=1)
        w.writeframes((stereo * 32767).astype(np.int16).tobytes())

    kind = segment["kind"]
    intro = 1.0 if kind in ("jingle", "advert") else 1.2
    bed_vol = {"jingle": 0.16, "advert": 0.12}.get(kind, 0.05)
    tail = 1.2
    total = intro + voice_dur + tail
    back_wav = os.path.join(TMP, name + "-back.wav")
    v3.sting_track(total, station["bpm"], station["root"],
                   station["style"], station["motif"],
                   energy=0.55 if kind == "news" else 1.0).write_wav(back_wav)
    tail_start = total - tail
    bed_expr = (f"if(lt(t,{intro:.2f}),0.40,"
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
    v3.master(mix, out, "64k")
    for wav in (voice_wav, back_wav, mix):  # /tmp is small; keep it lean
        try:
            os.remove(wav)
        except OSError:
            pass
    print(f"{name}.mp3 voice={voice_dur:.1f}s "
          f"total={v3.duration(out):.2f}s", flush=True)
    return out


def library_totals():
    files = sorted(f for f in os.listdir(v3.OUT) if f.endswith(".mp3"))
    total_dur = 0.0
    total_bytes = 0
    for f in files:
        path = os.path.join(v3.OUT, f)
        total_dur += v3.duration(path)
        total_bytes += os.path.getsize(path)
    return dict(files=len(files), durationSec=round(total_dur, 2),
                minutes=round(total_dur / 60, 2), bytes=total_bytes)


def write_manifest():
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
            songKey=s["songKey"], linkType=s["linkType"]))
    manifest = dict(
        generatedBy="scripts/generate-radio-v7.py",
        note=("72 short timeless segments (24 per station), 64k MP3, "
              "late-streamed only. songKey/linkType attach song intro "
              "and back-announce segments to the existing real song "
              "files; no song audio is embedded in these segments."),
        before=BEFORE,
        after=library_totals(),
        renamedExisting=[dict(oldFile=a, newFile=b)
                         for a, b in RENAMED_EXISTING],
        regeneratedExisting=REGENERATED_EXISTING,
        segments=entries)
    out = os.path.join(ROOT, "docs", "radio", "radio-v7-manifest.json")
    with open(out, "w") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"manifest: {out} ({len(entries)} segments)")
    return manifest


def main(argv):
    force = "--force" in argv
    only = {a for a in argv if not a.startswith("--")}
    selected = [s for s in SEGMENTS if not only or s["key"] in only]
    missing = only - {s["key"] for s in selected}
    if missing:
        raise SystemExit(f"unknown segment key(s): {', '.join(sorted(missing))}")

    todo = []
    for s in selected:
        out = os.path.join(v3.OUT, s["file"] + ".mp3")
        if os.path.exists(out) and not force and not only:
            print(f"reuse {s['file']}.mp3", flush=True)
        else:
            todo.append(s)

    # Synthesise every needed line across all segments, a few at a time.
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
        tts_with_retry(text, voice, path, label)

    if jobs:
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            list(pool.map(synth, jobs))

    for s in todo:
        make_segment(s, raw[s["key"]])

    manifest = write_manifest()
    new_dur = sum(e["durationSec"] for e in manifest["segments"])
    new_bytes = sum(e["bytes"] for e in manifest["segments"])
    print(f"done: {len(todo)} generated, {len(selected) - len(todo)} "
          f"reused; v7 set {len(manifest['segments'])} segments, "
          f"{new_dur:.1f}s ({new_dur / 60:.2f} min), {new_bytes} bytes")
    print(f"library after: {manifest['after']}")
    if RETRIES:
        print(f"TTS retries that recovered: {RETRIES}")
    if FAILURES:
        print(f"TTS failures: {FAILURES}")


if __name__ == "__main__":
    main(sys.argv[1:])
