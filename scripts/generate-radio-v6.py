#!/usr/bin/env python3
"""City radio v6: time-of-day jingles (Shem: more jingles, shows must
correlate with game time morning/afternoon/evening/night).

Ten new station/show jingles in clear standard English, same approach
as generate-radio-v3.py (Nigerian TTS voices, numpy beds/stings,
loudnorm master at 96k into public/audio/radio/). No songs here:
the only songs on the radio are Shem's uploaded real songs
(Pass It Round, Bless, Money, Happy Hour); AI-sung songs were removed.
"""
import importlib.util
import os

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location(
    "radio_v3", os.path.join(HERE, "generate-radio-v3.py"))
v3 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(v3)
v3.TMP = "/tmp/city-radio-v6"
os.makedirs(v3.TMP, exist_ok=True)
os.makedirs(v3.OUT, exist_ok=True)

JINGLES = [
    ("jingle-area-afternoon", v3.F_PRES,
     "Area FM Afternoon! Music, market prices and good conversation, "
     "on one zero one point five, your city station.",
     "afro", 112, 55, [67, 72, 76, 72]),
    ("jingle-area-evening", v3.M_PRES,
     "Area FM Evening! Drive home safely with music, sports and "
     "traffic news, on one zero one point five.",
     "afro", 106, 50, [62, 66, 69, 74]),
    ("jingle-area-night", v3.F_WARM,
     "Area FM at night. Gentle music and friendly voices, keeping "
     "you company until close, on one zero one point five.",
     "high", 92, 53, [65, 69, 72, 69]),
    ("jingle-highlife-morning", v3.M_RICH,
     "Highlife Gold in the morning. Golden guitars to start your "
     "day, on ninety eight point one.",
     "high", 100, 55, [67, 71, 74, 79]),
    ("jingle-highlife-night", v3.F_WARM,
     "Highlife Gold at night. Golden memories and gentle music, "
     "on ninety eight point one.",
     "high", 90, 53, [65, 69, 74, 69]),
    ("jingle-street-morning", v3.M_TRAF,
     "Street Wave in the morning! Wake up, turn it up, and let the "
     "whole street hear the music, on one zero five point three!",
     "piano", 116, 57, [69, 72, 76, 81]),
    ("jingle-street-night", v3.F_PRES,
     "Street Wave at night. The city is still moving, and so is "
     "the music, on one zero five point three.",
     "piano", 104, 55, [67, 72, 76, 79]),
    ("jingle-sports", v3.M_TRAF,
     "City Sports Desk! Every goal and every result, right here "
     "on Area FM.",
     "afro", 118, 52, [64, 67, 71, 76]),
    ("jingle-weather", v3.F_NEWS,
     "City Weather. Sunshine, rain or breeze, hear it first, "
     "right here.",
     "news", 98, 53, [65, 69, 72]),
    ("jingle-market", v3.F_AD,
     "City Market Prices! Know the price before you buy, only on "
     "Area FM.",
     "afro", 112, 55, [67, 71, 74, 71]),
]


def main():
    for name, voice, text, style, bpm, root, motif in JINGLES:
        v3.make_item(name, voice, text, style, bpm, root, motif,
                     min_dur=6.0, max_dur=10.0, bed_vol=0.28,
                     jingle_fx=True)
    print("done")


if __name__ == "__main__":
    main()
