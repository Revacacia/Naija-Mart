# Street Wave 105.3: Wake Up Wave and Daypart Shows

Original scripted programming for the Street Wave city radio station.
Written in clear, standard English throughout.

- Station: Street Wave, one zero five point three
- Hosts: DJ Kolo (male) and Zara (female)
- Supporting voices: station announcer (also the fictional advert voice)
and news reader
- Delivery: text-to-speech at speed 92, with a low music bed under
speech and a louder station motif at the head and tail of each scene
- Mastering: loudness normalised, 96k MP3, one streamed file per scene
or link
- Generator: `scripts/generate-radio-street.py`

The morning show is produced as seven separate scene files so the
game can stream them in order, one at a time. Afternoon, evening and
night shows match their time of day. Presenter links discuss each song
before and after it plays. The only songs are the uploaded real songs:
"Happy Hour" by The White, "Money" by Dah Boy, "Bless" by Dah Boy (named
as a request choice), and "Pass It Round" by Not So Really. No song is
embedded in any file below; the game playlist plays the existing song
files around these links.

## Morning: Wake Up Wave

### Scene 1: Opening

File: `public/audio/radio/show-street-wave-morning-opening.mp3`

[Station motif.]

**Announcer:** Street Wave, one zero five point three. Wake Up Wave,
with DJ Kolo and Zara. Music, street news, and real conversation to
start your day.

**DJ Kolo:** Good morning, city. I am DJ Kolo, and this is Wake Up
Wave on Street Wave.

**Zara:** And I am Zara. If you are on a bus, at a bus stop, opening a
shop, or getting ready for school, you are in the right place.

**DJ Kolo:** Today we have our Street Check, a conversation about young
people building skills and small businesses, the news and traffic, your
greetings, and music.

**Zara:** Later this morning we will play Happy Hour by The White, so
stay with us and start the day in a good mood.

### Scene 2: The Street Check

File: `public/audio/radio/show-street-wave-morning-street-check.mp3`

**Zara:** Time for the Street Check, where we hear what people are
talking about around the city this morning.

**DJ Kolo:** First, a local dance crew will hold an open practice at the
community court this weekend. Young dancers can join for free and learn
from experienced performers.

**Zara:** Artists have also finished a bright new mural near the main
bus stop. It shows students, traders, riders, and musicians sharing one
busy street.

**DJ Kolo:** At the football viewing centre, fans are already arguing in
a friendly way about the weekend matches. Please remember, support your
team, but respect every other supporter.

**Zara:** And in the barbershops, the big question this week is which
song should open the morning playlist. Many listeners have asked for
Happy Hour by The White, and we will play it later in this programme.

### Scene 3: Advert and Host Reaction

File: `public/audio/radio/show-street-wave-morning-advert.mp3`

[The product in this advert is fictional.]

**Advert announcer:** On your feet all day? Try Bounce Step trainers.
They are light, soft inside, and made for long walks, busy markets, and
the journey home. Bounce Step trainers. Walk far, and stay comfortable.

**DJ Kolo:** Zara, comfortable shoes matter in this city. Some people
walk from the bus stop to work and stand all day after that.

**Zara:** That is true, Kolo. Good shoes, enough water, and a short rest
when you can take one will help you finish the day strong.

### Scene 4: Main Conversation

File: `public/audio/radio/show-street-wave-morning-conversation.mp3`

**DJ Kolo:** Our main conversation today is about young people who are
building skills, small businesses, and a future with their own hands.

**Zara:** Every week we meet young tailors, hairdressers, phone
repairers, bakers, designers, and video editors. Many of them learned by
watching, practising, and asking questions.

**DJ Kolo:** A phone can be more than entertainment. It can hold your
price list, your customer messages, your photos of finished work, and
your records for the week.

**Zara:** But a skill needs patience. Your first customer may come
slowly, and your first design may not be perfect. Keep learning, and let
every job teach you something.

**DJ Kolo:** Money also needs a plan. Save a little from every payment,
know the cost of your materials, and do not spend business money as if
it were personal money.

**Zara:** And please treat customers well. Answer messages politely,
keep your promises, and deliver on time. A good name can bring you more
work than any advert.

**DJ Kolo:** To every young person listening this morning, start where
you are. Learn one skill well, serve people honestly, and build step by
step.

**Zara:** We are proud of you. This city moves because ordinary people
wake up, work hard, and help one another every day.

### Scene 5: News and Traffic

File: `public/audio/radio/show-street-wave-morning-news-traffic.mp3`

**DJ Kolo:** Now let us hear the morning news and traffic.

**News reader:** Good morning. Traffic is moving slowly near the main
junction because of road repairs. Drivers should allow extra time, keep
a safe distance, and follow the directions of traffic officers.

**News reader:** Buses on the market road are running normally, but the
bus stops are busy. Passengers are advised to arrive early and keep
their bags close in crowded places.

**News reader:** The city youth centre will open a free computer class
for students this month. Places are limited, so interested students
should register at the centre office.

**News reader:** Finally, health workers remind everyone to drink clean
water during the hot part of the day. That is the news and traffic this
morning.

**Zara:** Thank you. Please travel safely, be patient in traffic, and
look out for children crossing the road on their way to school.

### Scene 6: Music Introduction

File: `public/audio/radio/show-street-wave-morning-music.mp3`

[The song is not embedded in this file. The game playlist should play
the uploaded "Happy Hour" song file immediately after this scene.]

**DJ Kolo:** It is time for music on Wake Up Wave, and this is the song
many of you requested during the Street Check.

**Zara:** Happy Hour by The White is about leaving stress behind for a
while, protecting your peace of mind, and enjoying good people around
you.

**DJ Kolo:** I like that message in the morning, Zara. Work is
important, but a clear mind and a happy heart help us do that work well.

**Zara:** Exactly. So wherever you are listening, turn it up a little.
Here is Happy Hour, by The White, on Street Wave.

### Scene 7: Listener Greetings, Weather and Closing

File: `public/audio/radio/show-street-wave-morning-shoutouts-signoff.mp3`

**Zara:** Before we close the morning show, here are some greetings from
our listeners.

**DJ Kolo:** Ibrahim greets the riders at the main junction and thanks
them for taking people to work safely every morning.

**Zara:** Blessing sends love to her classmates and wishes them success
in their examinations this term.

**DJ Kolo:** Mr Ade greets the young barbers on his street and
encourages them to keep learning and keep their shops clean.

**Zara:** Today will be warm and bright, with a gentle breeze later.
Please drink water, and take care if clouds bring rain in the afternoon.

**DJ Kolo:** That is the end of Wake Up Wave for today. I am DJ
Kolo.

**Zara:** And I am Zara. Thank you for starting your morning with us on
Street Wave, one zero five point three.

**DJ Kolo:** Stay with the station. This afternoon, the request line
opens, and your favourite songs are coming up next.

## Afternoon, Evening and Night Shows

### Afternoon: Request Line

File: `public/audio/radio/show-street-afternoon-requests.mp3`

**DJ Kolo:** Good afternoon, city. DJ Kolo and Zara are back on Street
Wave, and the request line is now open.

**Zara:** The sun is high, lunch is finished for many people, and
students will soon be on their way home. Tell us which song will carry
you through the afternoon.

**DJ Kolo:** You can request Happy Hour by The White if you need good
energy, Money by Dah Boy if you are focused on your work, Bless by Dah
Boy if you are feeling thankful, or Pass It Round by Not So Really if
you want to share some joy.

**Zara:** Send your name, your area, and the person you want to greet.
We will read as many messages as we can between the songs.

**DJ Kolo:** If you are working outside this afternoon, please drink
water and rest in the shade when you can.

**Zara:** Your requests are coming up next, right here on Street Wave,
one zero five point three.

### Evening: Evening Drive

File: `public/audio/radio/show-street-evening-drive.mp3`

**Zara:** Good evening, and welcome to the Evening Drive on Street Wave.
I am Zara.

**DJ Kolo:** And I am DJ Kolo. Work is closing, buses are full, and many
of us are on the road home. We will keep you company with music and
traffic news.

**Zara:** Traffic is slow near the main junction, so please be patient,
keep your distance, and do not rush through busy crossings.

**DJ Kolo:** This is a good time to slow down and be thankful for the
day. That is why many listeners ask for Bless by Dah Boy on the journey
home.

**Zara:** When you arrive home, greet your family, eat well, and rest.
Tomorrow is another chance to build something good.

**DJ Kolo:** Stay with us. More music for the drive home is coming up
next on Street Wave.

### Night: Night Wave

File: `public/audio/radio/show-street-night-outside.mp3`

**DJ Kolo:** Good night, city. This is Night Wave on Street Wave, with
DJ Kolo and Zara.

**Zara:** The streets are quieter now, but the city is still awake.
Riders are finishing their last journeys, food sellers are serving late
customers, and friends are talking under the street lights.

**DJ Kolo:** If you are still outside, please stay in bright places,
travel with people you trust, and let your family know where you are.

**Zara:** For the night mood, listeners often ask for Pass It Round by
Not So Really, because it reminds us to share kindness, or Happy Hour by
The White, because it helps us leave the stress of the day behind.

**DJ Kolo:** Thank you for spending your night with us. Rest well, and
wake up ready for a new day.

**Zara:** Good night from Street Wave, one zero five point three. More
music is coming up next.

## Presenter Song Links

DJ Kolo and Zara discuss each song before naming the title and artist,
then reflect on it afterwards and point listeners to what is coming up
next.

### "Happy Hour" by The White: Presenter Introduction

File: `public/audio/radio/intro-street-happy.mp3`

[Play the uploaded "Happy Hour" song file immediately after this link.]

**DJ Kolo:** Zara, some days the work is heavy, the road is busy, and
your mind needs a short rest.

**Zara:** That is when a good song helps, Kolo. Friends, family, a
smile, and a little dancing can protect your peace of mind.

**DJ Kolo:** This next song carries exactly that feeling, and our
listeners ask for it again and again.

**Zara:** Turn it up wherever you are. Here is Happy Hour, by The White,
on Street Wave.

### "Happy Hour" by The White: Back-Announcement

File: `public/audio/radio/back-street-happy.mp3`

**Zara:** That was Happy Hour, by The White. No stress for a while, just
good people, good music, and a happy heart.

**DJ Kolo:** I love that message, Zara. Rest and joy are also part of a
good life, not only work.

**Zara:** Well said. Keep that energy with you today.

**DJ Kolo:** Stay with Street Wave. Your messages and more music are
coming up next.

### "Money" by Dah Boy: Presenter Introduction

File: `public/audio/radio/intro-street-money.mp3`

[Play the uploaded "Money" song file immediately after this link.]

**DJ Kolo:** Zara, everybody wants money, but honest money usually comes
after learning, patience, and hard work.

**Zara:** That is true. For many people, money means food for the
family, school fees, rent, and a better future for their children.

**DJ Kolo:** So this one is for everyone trading, studying, driving,
building, and working with focus today.

**Zara:** Here is Money, by Dah Boy, on Street Wave.

### "Money" by Dah Boy: Back-Announcement

File: `public/audio/radio/back-street-money.mp3`

**Zara:** That was Money, by Dah Boy. It has strong, focused energy for
people who are working toward a better life.

**DJ Kolo:** And it reminds us to remember the reason for the work:
family, freedom, good service, and a future we can be proud of.

**Zara:** Work hard, save wisely, and treat people fairly along the way.

**DJ Kolo:** More music and conversation are coming up next on Street
Wave.

### "Pass It Round" by Not So Really: Presenter Introduction

File: `public/audio/radio/intro-street-pass.mp3`

[Play the uploaded "Pass It Round" song file immediately after this
link.]

**DJ Kolo:** Zara, a good day is not only made of big success. It can be
a shared meal, a kind word, or a friend who saves you a seat.

**Zara:** That is the heart of this next song: ordinary days, shared
joy, and passing a little hope to someone else.

**DJ Kolo:** If somebody helped you this week, this is your chance to
thank them and help another person in return.

**Zara:** Make a little space and sing along. Here is Pass It Round, by
Not So Really, on Street Wave.

### "Pass It Round" by Not So Really: Back-Announcement

File: `public/audio/radio/back-street-pass.mp3`

**Zara:** That was Pass It Round, by Not So Really. I love its reminder
that there is joy in the little things we share.

**DJ Kolo:** And when we have hope, time, or a helping hand to offer, we
pass it round to family, friends, and neighbours.

**Zara:** Beautifully said, Kolo. A kind street is a strong street.

**DJ Kolo:** Stay tuned. More music and your greetings are coming up
next on Street Wave.

## Jingles

### Afternoon Jingle

File: `public/audio/radio/jingle-street-afternoon.mp3`

**Zara:** Street Wave in the afternoon! Your requests, your greetings,
and the songs you love, on one zero five point three!

### Evening Jingle

File: `public/audio/radio/jingle-street-evening.mp3`

**DJ Kolo:** Street Wave in the evening! Music and traffic news for the
journey home, on one zero five point three!
