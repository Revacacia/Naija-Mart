# Highlife Gold 98.1: The Golden Morning

Original station programming script for Highlife Gold, written in
clear, standard English throughout. This is the station's own
programming: its own presenters, memories, conversation, news,
weather, greetings, daypart shows, song introductions, and jingles.

- Station: Highlife Gold, ninety eight point one
- Presenters: Uncle Bayo (male) and Mama Nkechi (female)
- Supporting voices: station announcer, advert announcer, news reader,
  each distinct from the presenters and from one another
- Delivery: text-to-speech at speed 92, with a low golden-guitar bed
  under speech and a louder station motif at the head and tail of
  each scene
- Mastering: loudness normalised, 96k MP3, one streamed file per scene
- Generator: `scripts/generate-radio-highlife.py`

The Golden Morning is produced as seven separate scene files so the
game can stream them in order, one at a time. Scene 6 introduces the
song "Bless" by Dah Boy but does not contain the song itself; the game
playlist should play the existing uploaded song file immediately after
it. No song audio is embedded in any file in this script: the only
songs on the station are the uploaded real songs, and the presenters
talk about each song before and after it plays. The one advert is for
a fictional product. Shows follow the time of day: The Golden Morning
in the morning, Afternoon Classics in the afternoon, The Golden Drive
in the evening, and Night Memories at night.

## Scene 1: Opening

File: `public/audio/radio/show-highlife-golden-morning-opening.mp3`

[Station motif.]

**Announcer:** Highlife Gold, ninety eight point one. The Golden Morning, with Uncle Bayo and Mama Nkechi. Golden guitars, warm memories, and music with a story.

**Uncle Bayo:** Good morning, dear listeners. I am Uncle Bayo, and it is a pleasure to welcome you to The Golden Morning on Highlife Gold.

**Mama Nkechi:** And I am Mama Nkechi. Whether you are preparing breakfast, travelling to work, or sitting quietly with a cup of tea, we are glad you are with us.

**Uncle Bayo:** This morning, we shall remember the dance halls and record shops of earlier years, talk about the songs that stay with us, and hear the news and weather.

**Mama Nkechi:** We shall also share a song about gratitude and honest work. So settle in, open the windows to the morning light, and let the golden guitars begin.

## Scene 2: Memories

File: `public/audio/radio/show-highlife-golden-morning-memories.mp3`

**Mama Nkechi:** Let us begin with memories. Uncle Bayo, when you hear a bright guitar line, where does your mind travel first?

**Uncle Bayo:** To the old community hall on Saturday evenings, Mama Nkechi. The chairs were arranged in neat rows, the band tuned each instrument with care, and families arrived in their finest clothes.

**Mama Nkechi:** I remember the record shop near the railway station. The owner cleaned every record before he placed it on the player, and customers listened without rushing one another.

**Uncle Bayo:** Those places taught us patience. A song was not only sound. It was a meeting place, a lesson in manners, and a reason to dress well and greet your neighbours.

**Mama Nkechi:** The city archive is now collecting photographs and posters from those years, so younger listeners can see the halls, the bands, and the audiences who kept the music alive.

**Uncle Bayo:** If your family has an old photograph at home, please keep it safe and write the names on the back. One day, that small picture may help tell the story of this city.

**Mama Nkechi:** And later this morning, we shall hear Bless by Dah Boy, a newer song with an older lesson: give thanks, work honestly, and remember the people who raised you.

## Scene 3: Advert and Presenter Reaction

File: `public/audio/radio/show-highlife-golden-morning-advert.mp3`

[The product in this advert is fictional.]

**Advert announcer:** When family and friends come to visit, serve Golden Palm Coconut Biscuits. Each biscuit is crisp, lightly sweet, and made with the warm taste of coconut. Enjoy them with tea in the morning or share them after supper. Golden Palm Coconut Biscuits. A golden taste for golden company.

**Uncle Bayo:** Mama Nkechi, that advert reminds me of Sunday visits, when the good biscuits were brought out only after everyone had greeted properly.

**Mama Nkechi:** And the children watched the plate very carefully, Uncle Bayo, hoping for one more biscuit before the adults finished their tea.

**Uncle Bayo:** Those small kindnesses stay in the memory. A warm welcome, a clean cup, and something sweet to share can make a house feel rich.

## Scene 4: Main Conversation

File: `public/audio/radio/show-highlife-golden-morning-conversation.mp3`

**Uncle Bayo:** Our conversation this morning asks a simple question: what makes a song last for many years?

**Mama Nkechi:** For me, it begins with a melody people can carry home. If a grandmother, a driver, and a young student can all hum the tune, the song has found a family.

**Uncle Bayo:** I agree, and I would add respect for the instruments. In highlife, the guitar does not rush. It answers the singer, leaves room for the horns, and invites everyone to dance.

**Mama Nkechi:** The words matter as well. A lasting song tells the truth about love, work, gratitude, loss, or hope. It gives people language for feelings they already carry.

**Uncle Bayo:** That is why older musicians must teach the younger ones properly. Talent is a gift, but timing, listening, and discipline turn talent into craft.

**Mama Nkechi:** And younger musicians bring fresh energy. When they honour the foundation and add their own voice, the music continues to grow instead of standing still.

**Uncle Bayo:** Listeners also have a part to play. Buy a ticket when you can, request the songs you love, and teach your children the names of the artists.

**Mama Nkechi:** A song survives because people keep choosing it. They play it at weddings, at family gatherings, and on quiet mornings when they need courage.

**Uncle Bayo:** So our golden rule is this: respect the melody, respect the story, and respect the people who made the music.

**Mama Nkechi:** If we do that, the next generation will not only hear these songs. They will understand why we loved them.

## Scene 5: City News and Weather

File: `public/audio/radio/show-highlife-golden-morning-news-weather.mp3`

**Uncle Bayo:** Now, let us hear the city news and the weather for today.

**News reader:** Good morning. The city museum will open a new exhibition this weekend, celebrating local bands, record shops, and dance halls. Visitors will see photographs, posters, instruments, and handwritten songbooks from several generations.

**News reader:** Road workers will inspect the river bridge this afternoon. One lane will remain open, but drivers should expect slow movement and follow the directions of traffic officers.

**News reader:** The public library has added a listening room where students can study music history and hear restored recordings with guidance from library staff.

**News reader:** Finally, the community health centre will offer free blood pressure checks this week, and older residents are encouraged to attend with a family member or friend.

**Mama Nkechi:** Thank you. The weather will be bright and warm this morning, with a gentle breeze across the city.

**Uncle Bayo:** Clouds may gather later in the afternoon, and a short shower is possible in a few districts. Please carry an umbrella if you will be away from home for long.

**Mama Nkechi:** The evening should be cooler and pleasant. If you are travelling after sunset, please drive carefully and allow extra time near the river bridge.

## Scene 6: Music Introduction

File: `public/audio/radio/show-highlife-golden-morning-music.mp3`

[The song is not embedded in this file. The game playlist should play the uploaded "Bless" song file immediately after this scene.]

**Mama Nkechi:** It is time for our featured song on The Golden Morning.

**Uncle Bayo:** Before we play it, let us talk about why we chose it. Bless, by Dah Boy, is a song of gratitude. It speaks about prayer, family, good health, and the dignity of honest work.

**Mama Nkechi:** I like the way it honours small beginnings. Many of us started with very little, but with faith, patience, and help from others, we built a life step by step.

**Uncle Bayo:** That message belongs on Highlife Gold. Our music has always reminded people to give thanks, respect their parents, and keep working with a clean heart.

**Mama Nkechi:** So, wherever you are this morning, receive this song as a blessing for your home and your work.

**Uncle Bayo:** Here is Bless, by Dah Boy, on Highlife Gold, ninety eight point one.

## Scene 7: Listener Greetings and Sign-Off

File: `public/audio/radio/show-highlife-golden-morning-shoutouts-signoff.mp3`

**Mama Nkechi:** Before we close, let us share greetings from some of our listeners.

**Uncle Bayo:** Mrs Adeyemi sends love to her grandchildren and asks them to visit this weekend for lunch and old photographs.

**Mama Nkechi:** Mr Okafor greets the retired teachers in his neighbourhood and thanks them for shaping so many lives with patience.

**Uncle Bayo:** Grace sends a special greeting to her mother, who taught her to dance in the family sitting room.

**Mama Nkechi:** And the members of the Harmony Social Club send warm wishes to everyone celebrating a birthday today.

**Uncle Bayo:** Thank you for spending the morning with us. I am Uncle Bayo.

**Mama Nkechi:** And I am Mama Nkechi. Stay with Highlife Gold for Afternoon Classics, with more golden guitars and your favourite memories.

**Uncle Bayo:** Until we meet again, be kind, travel safely, and keep a song in your heart.

**Mama Nkechi:** Goodbye for now, and have a blessed day.

## Other Daypart Shows

Each show below is a single scene file, written for its time of day
and presented by Uncle Bayo and Mama Nkechi, with the station
announcer opening each show.

### Afternoon Classics (afternoon)

File: `public/audio/radio/show-highlife-afternoon-classics.mp3`

**Announcer:** Highlife Gold, ninety eight point one. Afternoon Classics, with Uncle Bayo and Mama Nkechi.

**Uncle Bayo:** Good afternoon, dear listeners. The sun is high, lunch is finished for many of us, and it is time to slow down with the classics.

**Mama Nkechi:** Find a cool corner, pour a glass of water, and let the guitars carry the afternoon. We shall share memories, requests, and songs that never grow old.

**Uncle Bayo:** This afternoon, we are remembering the tailors, barbers, teachers, and traders who kept a small radio playing while they worked.

**Mama Nkechi:** Their shops were full of music, conversation, and the smell of fresh cloth, hot food, or polished leather. A good song made the working day feel lighter.

**Uncle Bayo:** Later in our music selection, listen for Money by Dah Boy, a reminder that honest ambition should serve the family and build a better future.

**Mama Nkechi:** And we shall also pass a little joy around with Pass It Round by Not So Really, because an ordinary afternoon can still hold a beautiful moment.

**Uncle Bayo:** So stay with us through the heat of the day. Highlife Gold will keep the shade cool and the memories warm.

### The Golden Drive (evening)

File: `public/audio/radio/show-highlife-evening-golden-drive.mp3`

**Announcer:** Highlife Gold, ninety eight point one. The Golden Drive, with Uncle Bayo and Mama Nkechi.

**Uncle Bayo:** Good evening, dear listeners. The working day is ending, the light is turning gold, and many of you are travelling home.

**Mama Nkechi:** Please drive carefully, keep a safe distance, and give other road users room. There is no prize for reaching home in a hurry.

**Uncle Bayo:** This evening, we shall ease the journey with warm guitars, gentle horns, and songs for family supper and quiet conversation.

**Mama Nkechi:** Later, Happy Hour by The White will help us leave the stress of the day behind and remember the value of peace of mind.

**Uncle Bayo:** If you are on a bus or walking home, we are pleased to keep you company. If you are already home, put your feet up and enjoy the music.

**Mama Nkechi:** Welcome to The Golden Drive. Let us travel home safely, together.

### Night Memories (night)

File: `public/audio/radio/show-highlife-night-memories.mp3`

**Announcer:** Highlife Gold, ninety eight point one. Night Memories, with Uncle Bayo and Mama Nkechi.

**Uncle Bayo:** Good night, dear listeners. The city is quieter now, the lamps are lit, and the old songs sound even sweeter.

**Mama Nkechi:** This is the hour for photographs, letters, and gentle thoughts of the people who have shaped our lives.

**Uncle Bayo:** We shall keep the music soft and the conversation warm, with space to remember parents, old friends, first dances, and journeys that brought us home.

**Mama Nkechi:** If you are preparing for bed, we wish you peaceful rest. If you are working through the night, we are honoured to keep you company.

**Uncle Bayo:** Later in the night, Bless by Dah Boy will remind us to give thanks for family, health, and another day completed.

**Mama Nkechi:** Stay with Highlife Gold, ninety eight point one, where the memories are golden and the night is kind.

## Presenter Song Introductions and Back-Announcements

Uncle Bayo and Mama Nkechi discuss each song before it plays and
reflect on it afterwards, naming the title and artist and pointing
listeners to what is coming up next. The songs themselves are the
uploaded real recordings and are not embedded in these files.

### Bless by Dah Boy: Introduction

File: `public/audio/radio/intro-highlife-bless.mp3`

**Uncle Bayo:** Mama Nkechi, some songs arrive like a prayer at the start of work. They remind us to thank God, honour our family, and begin again with hope.

**Mama Nkechi:** That is exactly the spirit of our next song. It celebrates grace, good health, honest effort, and the small beginnings that grow into a testimony.

**Uncle Bayo:** For every listener building a future step by step, here is Bless, by Dah Boy, coming up next on Highlife Gold.

### Bless by Dah Boy: Back-Announcement

File: `public/audio/radio/back-highlife-bless.mp3`

**Mama Nkechi:** That was Bless, by Dah Boy. I love its gratitude: for life, for family, for health, and for the strength to keep showing up.

**Uncle Bayo:** It also reminds us that success should make us kinder, not prouder. A blessed person remembers the hands that helped along the way.

**Mama Nkechi:** Beautifully said, Uncle Bayo. Stay with us, because more golden music and warm conversation are coming up next on Highlife Gold.

### Pass It Round by Not So Really: Introduction

File: `public/audio/radio/intro-highlife-pass.mp3`

**Mama Nkechi:** Uncle Bayo, happiness does not always arrive with a big celebration. Sometimes it is a shared meal, a saved seat, or laughter from the next room.

**Uncle Bayo:** And when joy comes to us, we should not lock it away. We should pass a little hope to family, friends, and neighbours.

**Mama Nkechi:** That is the heart of our next song. Here is Pass It Round, by Not So Really, coming up next on Highlife Gold.

### Pass It Round by Not So Really: Back-Announcement

File: `public/audio/radio/back-highlife-pass.mp3`

**Uncle Bayo:** That was Pass It Round, by Not So Really. It reminds us that ordinary days can hold extraordinary kindness.

**Mama Nkechi:** A helping hand, a kind word, and a little patience can travel from one person to another and change the whole street.

**Uncle Bayo:** So keep passing the joy around, dear listeners. More golden music and friendly conversation are coming up next on Highlife Gold.

### Happy Hour by The White: Introduction

File: `public/audio/radio/intro-highlife-happy.mp3`

**Uncle Bayo:** Mama Nkechi, after a long day, a person needs permission to rest, smile, and protect a peaceful mind.

**Mama Nkechi:** I agree, Uncle Bayo. Good friends, family, music, and a little dancing can restore the heart better than worry.

**Uncle Bayo:** Then let us enjoy that feeling together. Here is Happy Hour, by The White, coming up next on Highlife Gold.

### Happy Hour by The White: Back-Announcement

File: `public/audio/radio/back-highlife-happy.mp3`

**Mama Nkechi:** That was Happy Hour, by The White. It leaves stress at the door and invites good people to enjoy the moment.

**Uncle Bayo:** Life has serious duties, but rest and laughter are also part of a wise life. We must make room for both.

**Mama Nkechi:** Well said. Stay with Highlife Gold, because more golden guitars and warm company are coming up next.

## Daypart Jingles

Station jingles for the afternoon and evening, spoken by the station
announcer with a short tag from each presenter over the golden-guitar
motif.

### Afternoon Jingle

File: `public/audio/radio/jingle-highlife-afternoon.mp3`

**Announcer:** Highlife Gold in the afternoon. Golden guitars, cool shade, and classics for the heart of the day, on ninety eight point one.

**Uncle Bayo:** I am Uncle Bayo.

**Mama Nkechi:** And I am Mama Nkechi. Stay with Highlife Gold.

### Evening Jingle

File: `public/audio/radio/jingle-highlife-evening.mp3`

**Announcer:** Highlife Gold in the evening. The Golden Drive home, with warm music and safe company, on ninety eight point one.

**Uncle Bayo:** Travel safely, dear listeners.

**Mama Nkechi:** We shall keep you company all the way home.
