# City Radio v7: Short Timeless Segments

Generator: `scripts/generate-radio-v7.py`
Manifest: `docs/radio/radio-v7-manifest.json`

72 new short segments, 24 per station (Area FM 101.5 with Tobi and
Kemi, Highlife Gold 98.1 with Uncle Bayo and Mama Nkechi, Street
Wave 105.3 with DJ Kolo and Zara), mastered at 64k MP3 for late
streaming. Each station gains an extra intro and back-announce for
each of the four uploaded real songs ("Pass It Round" by Not So
Really, "Bless" and "Money" by Dah Boy, "Happy Hour" by The White),
plus jingles, fictional adverts, news, weather, traffic, presenter
links, caller and message segments, time checks, power gist, and
market, shop, transport, school, sport and community items. No song
audio is embedded in these files; the manifest's `songKey` and
`linkType` fields say which existing song file each intro or
back-announce attaches to.

All wording is timeless, so segments can rotate on any day. The same
pass removed dated show references from the existing morning shows:
the eight Morning Cruise scene files were renamed without their
number suffix (see `renamedExisting` in the manifest), and five
scenes were regenerated with timeless welcome and sign-off wording
(see `regeneratedExisting`).

Library before this pass: 101 files, 59.98 minutes. After: 173
files, 75.90 minutes, of which the v7 set is 72 files and 16.01
minutes.
