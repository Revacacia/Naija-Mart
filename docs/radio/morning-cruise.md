# Area FM: The Morning Cruise

Original show script for the city radio in Naija Mart Simulator.
Written in clear, standard English throughout.

- Station: Area FM, one zero one point five
- Hosts: Tobi (male) and Kemi (female)
- Supporting voices: station announcer, advert announcer, news reader
- Delivery: text-to-speech at speed 92, with a low music bed under
  speech and a louder station motif at the head and tail of each scene
- Mastering: loudness normalised, 96k MP3, one streamed file per scene
- Generator: `scripts/generate-radio-v5.py`

The show is produced as eight separate scene files so the game can
stream them in order, one at a time. Scene 6 introduces the song
"Pass It Round" by Not So Really but does not contain the song itself; the
game playlist should play the existing song file immediately after it.

## Scene 1: Opening

File: `public/audio/radio/show-morning-cruise-opening.mp3`

[Station motif.]

**Announcer:** Area FM, one zero one point five. The Morning Cruise,
with Tobi and Kemi. Start your day with clear news, good music, and
friendly conversation.

**Tobi:** Good morning, everyone. I am Tobi, and welcome to
The Morning Cruise on Area FM.

**Kemi:** And I am Kemi. Whether you are at home, at work, in a bus,
or opening your shop, we are pleased to keep you company this morning.

**Tobi:** Today we will share entertainment news, a conversation about
city life and small business, the main news, listener greetings, and
the weather.

**Kemi:** Please stay with us, enjoy the music, and start your day
with a clear mind and a hopeful heart.

## Scene 2: Entertainment Update

File: `public/audio/radio/show-morning-cruise-gist.mp3`

**Kemi:** It is time for our entertainment update. The City Festival
has announced that local singers, dancers, and film makers will take a
leading place in this year's programme.

**Tobi:** That is good news for young artists in the city. The
festival will also hold free workshops for students who want to learn
music production, acting, and stage design.

**Kemi:** A new community theatre group will present its first play at
the central hall this weekend. The story follows two neighbours who
learn to solve a problem together.

**Tobi:** Tickets for students will cost less than regular tickets,
and families are welcome. Please arrive early, because the hall is
expected to fill quickly.

**Kemi:** And later in this programme, we will play Pass It Round by
Not So Really, a song that many listeners have requested this week.

## Scene 3: Advert and Host Reaction

File: `public/audio/radio/show-morning-cruise-advert.mp3`

[The product in this advert is fictional.]

**Advert announcer:** Are busy mornings making breakfast difficult?
Try Golden Morning Oat Drink. It is smooth, filling, and ready in one
minute. Add cold water, stir well, and enjoy a warm taste of oats,
milk, and honey. Golden Morning Oat Drink. A simple start to a busy
day.

**Tobi:** Kemi, that advert makes breakfast sound very easy.

**Kemi:** It does, Tobi. A good breakfast can help us think clearly
and work with energy, especially on a long morning.

**Tobi:** That is true. Please eat well before you leave home, and
remember to drink enough water during the day.

## Scene 4: Main Conversation

File: `public/audio/radio/show-morning-cruise-conversation.mp3`

**Tobi:** Our main conversation today is about city life and the small
businesses that help our neighbourhoods grow.

**Kemi:** When I walk through the city in the morning, I see bread
sellers, tailors, phone repairers, food sellers, and shop owners
preparing for the day. Each person is building something with care.

**Tobi:** Many of these businesses start with very little money. The
owner must buy stock, pay rent, serve customers, and still keep
careful records at the end of the day.

**Kemi:** Good records are important. A shop owner should know which
products sell quickly, which products remain on the shelf, and how much
money is needed for the next order.

**Tobi:** Customer care also matters. A friendly greeting, a fair
price, and a clean shop can bring people back again and again.

**Kemi:** I agree. Trust is valuable. If a customer receives the
correct change and a good product, that customer will often tell
friends and family about the shop.

**Tobi:** City life can be busy and sometimes difficult. Transport may
be slow, prices may change, and the weather may interrupt our plans.
Still, people continue to help one another.

**Kemi:** A neighbour may watch a shop for a few minutes. A driver may
wait for an older passenger. A teacher may stay after school to help a
student. These small actions make the city stronger.

**Tobi:** For anyone starting a business, our message today is simple.
Begin with what you have, learn from your customers, keep your records
clear, and improve one step at a time.

**Kemi:** And for customers, please support the honest small
businesses near you when you can. Your purchase may help a family,
create work for a young person, and keep your street active.

## Scene 5: City News

File: `public/audio/radio/show-morning-cruise-news.mp3`

**Tobi:** Now, let us listen to the main city news.

**News reader:** Good morning. City council workers have begun repairs
on the main junction road. Drivers are advised to use the market road
during busy hours and to follow the directions of traffic officers.

**News reader:** The central library will open for longer hours this
month to support students preparing for examinations. Reading rooms
will remain open in the evening, and staff will offer free study
guidance.

**News reader:** Traders at the central market have agreed to keep
walkways clear for customers. Market leaders say clear paths will make
shopping safer and easier for older people and children.

**News reader:** Finally, health workers will visit community centres
this week to provide free blood pressure checks and advice about clean
drinking water. That is the city news this morning.

**Kemi:** Thank you. Please drive carefully near the road repairs, and
allow extra time for your journey today.

## Scene 6: Music Introduction

File: `public/audio/radio/show-morning-cruise-music.mp3`

[The song is not embedded in this file. The game playlist should play
the uploaded "Pass It Round" song file immediately after this scene.]

**Tobi:** It is time for music on The Morning Cruise.

**Kemi:** Our next song is Pass It Round, performed by Not So Really. It is a
bright song about hope, hard work, and the people who make this city
shine.

**Tobi:** Wherever you are listening, we hope this song gives you
energy for the rest of the morning.

**Kemi:** Please enjoy Pass It Round by Not So Really, here on Area FM.

## Scene 7: Listener Greetings

File: `public/audio/radio/show-morning-cruise-shoutouts.mp3`

**Kemi:** Now we will read some greetings from our listeners.

**Tobi:** Amina sends a warm greeting to her mother and thanks her for
preparing breakfast before school every day.

**Kemi:** Chinedu greets the workers at the central market and wishes
them a safe and successful day.

**Tobi:** Mrs Bello sends encouragement to her students. She says,
please read a little every day, ask questions, and believe in your
ability to learn.

**Kemi:** Emeka greets his friends at the bus stop and thanks the
drivers who take people to work and school each morning.

**Tobi:** Funke sends a special greeting to her sister, who has just
opened a small tailoring shop. She wishes her many happy customers.

**Kemi:** Thank you to everyone who sent a message. We appreciate you
for listening to Area FM and for sharing your kind words with the city.

## Scene 8: Weather and Closing

File: `public/audio/radio/show-morning-cruise-weather-signoff.mp3`

**Tobi:** Before we close, here is the weather for today.

**Kemi:** The morning will be bright and warm, with sunshine across
most parts of the city. Please drink water and wear a cap if you will
be outside for a long time.

**Tobi:** Clouds may gather in the afternoon, and light rain may fall
in some areas. If you are drying clothes outside, please watch the sky
and bring them in before the rain begins.

**Kemi:** The evening should be cooler, with a gentle breeze. Drivers
should take extra care if the roads become wet.

**Tobi:** That brings us to the end of The Morning Cruise for today.
I am Tobi.

**Kemi:** And I am Kemi. Thank you for spending your morning with us
on Area FM, one zero one point five.

**Tobi:** Please be kind to one another, support honest work in your
neighbourhood, and travel safely today.

**Kemi:** We will return with more music, news, and conversation. Until
then, goodbye, and have a wonderful day.
