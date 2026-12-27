#!/usr/bin/env python3
"""City radio v2 (Shem): stations belong to the CITY, not Naija Mart.

High-quality shows (morning show, drive time, phone-in, sports,
entertainment, news, weather, traffic, market, adverts, City Talk
podcast) with Nigerian AI presenter voices over produced beds, plus
AI-generated VOCAL songs: AI singers perform original lyrics line by
line, pitch-shaped to the melody with harmonies/ad-libs over original
Afrobeats / highlife / amapiano backing. Not instrumentals.
Mastered loudness-normalised, 128k songs / 96k speech, streamed one
segment at a time by the game for low-end phones.
"""
import subprocess, math, os, wave, shutil
import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "public", "audio", "radio")
TMP = "/tmp/city-radio-v2-english-clear"
os.makedirs(OUT, exist_ok=True)
shutil.rmtree(TMP, ignore_errors=True)  # fresh cache: never reuse old song lines
os.makedirs(TMP, exist_ok=True)
SR = 44100
np.random.seed(11)

F_PRES="avocado_v2:vg_ng_f23"; M_PRES="avocado_v2:vg_ng_m27"
F_NEWS="avocado_v2:vg_ng_f04"; M_TRAF="avocado_v2:vg_ng_m30"
F_WARM="avocado_v2:vg_ng_f51"; M_RICH="avocado_v2:vg_ng_m23"
F_AD="avocado_v2:vg_ng_f06";   M_AD="avocado_v2:vg_ng_m33"

# ---------- backing composition (original, no samples) ----------
def env(n,a=0.005,d=0.12):
    e=np.ones(n); ai=min(n,int(a*SR)); di=min(n,int(d*SR))
    if ai:e[:ai]=np.linspace(0,1,ai)
    if di:e[-di:]*=np.linspace(1,0,di)**1.5
    return e
def tone(f,dur,kind="sine",vol=0.3):
    n=int(dur*SR); t=np.arange(n)/SR; ph=2*np.pi*f*t
    w={"sine":np.sin(ph),"tri":2/np.pi*np.arcsin(np.sin(ph)),
       "saw":2*(ph/(2*np.pi)%1)-1}.get(kind,np.sin(ph))
    return w*env(n,0.004,min(0.25,dur*0.7))*vol
def pluck(f,dur=0.5,vol=0.2):
    n=int(dur*SR); t=np.arange(n)/SR
    return (np.sin(2*np.pi*f*t)+0.55*np.sin(4*np.pi*f*t)+0.22*np.sin(6*np.pi*f*t))*np.exp(-t*7)*vol
def rhodes(f,dur=1.2,vol=0.15):
    n=int(dur*SR); t=np.arange(n)/SR
    return (np.sin(2*np.pi*f*t)+0.35*np.sin(4*np.pi*f*t)*np.exp(-t*4))*np.exp(-t*1.6)*env(n,0.006,0.2)*vol
def kick(vol=0.9):
    n=int(0.28*SR); t=np.arange(n)/SR; f=130*np.exp(-t*22)+42
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*13)*vol
def logdrum(f=98,vol=0.55):
    n=int(0.5*SR); t=np.arange(n)/SR; fr=f*(1.6*np.exp(-t*18)+1)
    return (np.sin(2*np.pi*np.cumsum(fr)/SR)+0.3*np.sin(4*np.pi*f*t)*np.exp(-t*9))*np.exp(-t*6.5)*vol
def snare(vol=0.4):
    n=int(0.18*SR); t=np.arange(n)/SR; nz=np.diff(np.concatenate([[0],np.random.randn(n)]))
    return (nz*0.7+np.sin(2*np.pi*190*t)*0.5)*np.exp(-t*26)*vol
def hat(vol=0.16,open_=False):
    dur=0.22 if open_ else 0.05; n=int(dur*SR); t=np.arange(n)/SR
    nz=np.diff(np.concatenate([[0],np.random.randn(n)])); nz=np.diff(np.concatenate([[0],nz]))
    return nz*np.exp(-t*(14 if open_ else 70))*vol
def shaker(vol=0.12):
    n=int(0.09*SR); t=np.arange(n)/SR; nz=np.diff(np.concatenate([[0],np.random.randn(n)]))
    return nz*np.sin(np.pi*np.minimum(1,t/0.09))**2*vol
def conga(f=220,vol=0.25):
    n=int(0.22*SR); t=np.arange(n)/SR
    return (np.sin(2*np.pi*f*t)+0.4*np.sin(2*np.pi*f*1.5*t))*np.exp(-t*20)*vol
NOTE=lambda m:440*2**((m-69)/12)

class Track:
    def __init__(self,dur): self.buf=np.zeros((int(dur*SR),2))
    def add(self,sig,at,pan=0.0):
        i=int(at*SR); j=min(len(self.buf),i+len(sig))
        if j<=i:return
        l=math.sqrt((1-pan)/2)*1.414; r=math.sqrt((1+pan)/2)*1.414
        self.buf[i:j,0]+=sig[:j-i]*l; self.buf[i:j,1]+=sig[:j-i]*r
    def write_wav(self,path):
        d=int(0.28*SR); echo=np.zeros_like(self.buf); echo[d:]=self.buf[:-d]*0.14
        x=np.tanh((self.buf+echo)*1.12)*0.8
        fi,fo=int(0.3*SR),int(1.4*SR)
        x[:fi]*=np.linspace(0,1,fi)[:,None]; x[-fo:]*=np.linspace(1,0,fo)[:,None]
        with wave.open(path,"wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(x,-1,1)*32767).astype(np.int16).tobytes())

def backing(style,bars,bpm):
    beat=60/bpm; tr=Track(bars*4*beat+1.6)
    prog={"afro":([[53,57,60],[50,53,57],[46,50,53],[48,52,55]],[41,38,34,36]),
          "high":([[55,59,62],[52,55,59],[48,52,55],[50,54,57]],[43,40,36,38]),
          "piano":([[57,60,64],[53,57,60],[55,59,62],[52,55,59]],[45,41,43,40])}[style]
    chords,roots=prog
    for bar in range(bars):
        t0=bar*4*beat; ch=chords[bar%4]; root=roots[bar%4]
        intro = bar<2
        for b in range(4):
            if style=="high":
                if b in (0,2): tr.add(kick(0.55),t0+b*beat)
                if b in (1,3): tr.add(snare(0.2),t0+b*beat)
            else:
                tr.add(kick(0.82 if not intro else 0.6),t0+b*beat)
                if style=="afro" and b in (1,3): tr.add(snare(0.32),t0+b*beat)
            for s8 in range(2):
                tr.add(hat(0.12 if s8 else 0.16),t0+(b+s8*0.5)*beat,pan=0.25)
                tr.add(shaker(0.1),t0+(b+s8*0.5+0.25)*beat,pan=-0.3)
        tr.add(conga(196,0.18),t0+1.5*beat,pan=-0.4); tr.add(conga(262,0.16),t0+3.5*beat,pan=0.4)
        if style=="piano":
            for step,off in [(0,0),(1.5,0),(2.5,3),(3.5,10)]:
                tr.add(logdrum(NOTE(root+off),0.5),t0+step*beat)
        elif style=="high":
            for step,off in [(0,0),(1,7),(2,12),(3,7)]:
                tr.add(tone(NOTE(root+off),0.4,"tri",0.3),t0+step*beat)
            arp=[ch[0]+12,ch[1]+12,ch[2]+12,ch[1]+19,ch[2]+12,ch[1]+12,ch[0]+19,ch[1]+12]
            for i,m in enumerate(arp):
                tr.add(pluck(NOTE(m),0.55,0.14),t0+i*0.5*beat,pan=-0.25 if i%2 else 0.25)
            if bar>=4 and bar%2==0:
                for m in ch: tr.add(tone(NOTE(m+12),0.35,"saw",0.04),t0+3*beat,pan=0.1)
        else:
            for step,off in [(0,0),(0.75,0),(1.5,12),(2.0,0),(2.75,7),(3.5,10)]:
                tr.add(tone(NOTE(root+off),0.32,"tri",0.34),t0+step*beat)
            for i in range(4):  # muted guitar chops, leave room for vocals
                tr.add(pluck(NOTE(ch[i%3]+12),0.22,0.07),t0+(i+0.5)*beat,pan=0.3)
        for i,m in enumerate(ch):
            tr.add(rhodes(NOTE(m+12),beat*3.7,0.1),t0+i*0.02,pan=-0.2+i*0.2)
    return tr

def jingle(path,notes,bpm=120):
    beat=60/bpm; tr=Track(len(notes)*beat+1.6)
    for i,m in enumerate(notes):
        tr.add(pluck(NOTE(m),0.7,0.2),i*beat,pan=0.15)
        tr.add(rhodes(NOTE(m-12),0.9,0.12),i*beat,pan=-0.15)
        if i%2==0: tr.add(kick(0.5),i*beat)
        tr.add(shaker(0.1),i*beat+beat/2,pan=0.3)
    wav=path.replace(".mp3",".wav"); tr.write_wav(wav)
    subprocess.run(["ffmpeg","-y","-v","error","-i",wav,"-codec:a","libmp3lame","-b:a","96k",path],check=True)
    os.remove(wav)

def bed(path,root=53,bpm=100,bars=8):
    beat=60/bpm; tr=Track(bars*4*beat+0.5)
    chords=[[root,root+4,root+7],[root-3,root,root+4],[root-7,root-3,root],[root-5,root-1,root+2]]
    for bar in range(bars):
        t0=bar*4*beat
        for i,m in enumerate(chords[bar%4]):
            tr.add(rhodes(NOTE(m+12),beat*3.8,0.1),t0,pan=-0.2+i*0.2)
        tr.add(tone(NOTE(root-12),beat*3.5,"tri",0.16),t0)
        for b in range(4): tr.add(shaker(0.05),t0+b*beat+beat/2,pan=0.3)
    wav=path.replace(".mp3",".wav"); tr.write_wav(wav)
    subprocess.run(["ffmpeg","-y","-v","error","-i",wav,"-codec:a","libmp3lame","-b:a","96k",path],check=True)
    os.remove(wav)

# ---------- voices ----------
def tts(text,voice,out,speed=92):
    subprocess.run(["/opt/hatch/bin/tts","speak","--voice",voice,"--language","en",
                    "--speed",str(speed),
                    "--output",out,"--text-stdin"],input=text.encode(),check=True,capture_output=True)
def duration(path):
    r=subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",path],
                     capture_output=True,text=True,check=True)
    return float(r.stdout.strip())
def master(inp,out,bitrate="96k"):
    subprocess.run(["ffmpeg","-y","-v","error","-i",inp,"-af",
                    "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100",
                    "-codec:a","libmp3lame","-b:a",bitrate,out],check=True)
def mix_bed(voice,bedf,out,bed_vol=0.08,bitrate="96k"):
    tmp=os.path.join(TMP,"mix-"+os.path.basename(out))
    subprocess.run(["ffmpeg","-y","-v","error","-i",voice,"-stream_loop","-1","-i",bedf,
                    "-filter_complex",
                    f"[1:a]volume={bed_vol}[bed];[0:a][bed]amix=inputs=2:duration=first:dropout_transition=0[a]",
                    "-map","[a]",tmp],check=True)
    master(tmp,out,bitrate)

SEGMENTS=[
 ("id-area",F_PRES,"Area FM, one hundred and one point five. The city's own station. Your street, your people, your music.","jingle-area"),
 ("presenter-morning",F_PRES,"Good morning, city people. This is Adaeze, live on the Morning Show. Buses are moving, the market is open, and the whole city is waking up. Stay with us for music, news, traffic and clear city stories. Please keep listening.","bed-talk"),
 ("presenter-link",M_PRES,"You are still listening to Tunde on Area FM, the city's own station at one hundred and one point five. That song is for everyone who is working hard in this city. Send your shout-out, tell us your area, and we will greet you on air. More music is coming after this break.","bed-talk"),
 ("presenter-requests",M_PRES,"The request line is now open, city people. Which song would you like to hear? Call us or send us a text message. Please also support the small businesses in your area. They are the heartbeat of this city.","bed-talk"),
 ("news",F_NEWS,"City news. Council workers have started repairing the damaged part of the main junction road, and they say the work will finish before the weekend. Traders at the central market have agreed to keep the walkways clear so customers can pass easily. The city library has extended its opening hours for students who are preparing for exams. That is the news this hour.","bed-news"),
 ("weather",F_WARM,"City weather. The sun will shine brightly this morning, so please drink water and remember your cap. Clouds may gather in the afternoon, and rain may fall in some areas. If your clothes are drying outside, please watch the sky. The evening will be a little cooler. That is the weather.","bed-news"),
 ("market",M_RICH,"City market price check. Garri is still selling well and the price has settled a little. Rice sellers say new stock has arrived at the central market. Tomatoes and peppers are plentiful this week, so this is a good time to buy. Bread bakers promise that fresh loaves will reach the shops before the afternoon. Prices can differ from shop to shop, so please compare before you buy.","bed-talk"),
 ("traffic",M_TRAF,"City traffic update. The main junction is moving slowly because buses are loading at the roadside. If you can use the back street, you will save time. Riders, please do not rush. The road will still be there. Movement is free around the market. Drive safely and arrive safely. This is Tunde with Area FM traffic.","bed-talk"),
 ("advert-garri",F_AD,"Mama Fresh Garri. Clean, dry, and ready for soaking or for swallow. No sand and no stories. Ask for Mama Fresh Garri at your nearest shop today. Mama Fresh, the garri you can trust.","bed-ad"),
 ("advert-phone",M_AD,"Is your phone screen cracked? Is your battery swollen? Do not worry. Quick Fix Phone Repairs will repair it while you wait. Original parts, honest prices, and a receipt for every repair. Quick Fix, at the main junction. Your phone will work well again.","bed-ad"),
 ("advert-city",F_PRES,"The City Festival is here again. Three days of music, food, games and culture at the central square. Bring your family and your friends, and come and celebrate the city we all love. City Festival. Our city, our pride. Please do not miss it.","bed-ad"),
 ("advert-suya",F_AD,"When evening comes, there is one place everyone trusts. Baba Suya Spot. Hot suya, soft masa, and a cold drink to finish your meal. Baba Suya Spot, by the junction. Come hungry and return home happy.","bed-ad"),
 ("id-highlife",M_RICH,"Highlife Gold, ninety-eight point one. The city's golden sound, from yesterday and today.","jingle-highlife"),
 ("presenter-highlife",M_RICH,"Welcome to Highlife Gold. I am your host, Uncle Bayo. Let us slow down a little, remember where we came from, and enjoy the guitar music. If your father is near, please invite him to listen. This programme is for our elders, and for young people with good taste.","bed-talk"),
 ("id-street",M_TRAF,"Street Wave, one hundred and five point three. The wave that is moving the whole city.","jingle-street"),
 ("presenter-street",M_TRAF,"Street Wave, we are outside tonight. This is DJ Kolo, and the energy will stay high. A big greeting to every rider, every student and every hard worker in this city. Turn the volume up and let the whole street hear the music.","bed-ad"),
]

SHOWS={
 "show-morning": ({"Adaeze":F_PRES,"Tunde":M_PRES}, """Adaeze: Good morning, city. Welcome to the Morning Show on Area FM. This is Adaeze.
Tunde: And this is Tunde. Adaeze, traffic at the junction is already building up.
Adaeze: That is true, but our people are strong. Today we have city news, market prices, sports, and the new song everyone is talking about.
Tunde: Later we will open the phone lines. What is one thing that would make this city better? Please start thinking about your answer.
Adaeze: Let us begin with music, and then we will share the city stories. City people, good morning to you all."""),
 "show-drive": ({"Tunde":M_PRES,"Adaeze":F_PRES}, """Tunde: Welcome to Drive Time on Area FM, the city's own station. This is Tunde, keeping you company on your way home.
Adaeze: And Adaeze is here with the evening stories. How was the market today, city people?
Tunde: Whether you are in a bus, in a car, or walking home, please relax. A traffic update is coming, and then sweet music all the way home.
Adaeze: Please remember, tomorrow is another chance. This city believes in your dreams."""),
 "show-phonein": ({"Tunde":M_PRES,"Caller":F_WARM}, """Tunde: It is phone-in time on Area FM. Caller, you are live on city radio. What is your name, and which area are you calling from?
Caller: My name is Blessing, and I am calling from the market side. I want to greet all the market women who wake up before sunrise every day. You are the real heroes of this city.
Tunde: Well said, Blessing. Market women, drivers, teachers and nurses, everyone who keeps this city moving, we greet you all.
Caller: Please, the council should also repair our street lights. Our road is too dark at night.
Tunde: We have heard you, and we will pass your message to the council. City people, this is your station. Please keep the calls coming."""),
 "show-sports": ({"Tunde":M_TRAF}, """Tunde: City Sports Desk. Our local team won their street football match yesterday by two goals to one, and the whole junction celebrated.
The city academy under-seventeen team has qualified for the regional finals. The coach says discipline and teamwork brought them this far.
This weekend, the central square will host a five-a-side tournament. Registration is still open for any team that is ready to play.
That is the sports news. City people, please support our young stars."""),
 "show-entertainment": ({"Adaeze":F_PRES}, """Adaeze: It is time for entertainment news. The City Festival line-up is out, and this year our own local artists will headline the show. This is a big moment for the city.
The new song, City Is Shining, is playing in every bus and barbershop. Zara has made the whole city proud.
Film makers in the city have announced open auditions for young actors next week. If acting is your dream, please do not hide your talent.
That is the entertainment news. More music is coming."""),
 "podcast-city-talk": ({"Adaeze":F_PRES,"Tunde":M_PRES}, """Adaeze: Welcome to City Talk, the podcast about the city we are building together. This is Adaeze.
Tunde: And this is Tunde. Today we are talking about what makes a city a sweet place to live.
Adaeze: For me, it is the people. A neighbour who greets you, a shop owner who remembers your name, and a driver who waits for an elderly woman to cross the road.
Tunde: That is true. But let us be honest. Electricity, good roads and clean water also matter. When the basics work, people can plan their lives.
Adaeze: Small actions build a great city. Keep the front of your house clean, respect the queue, and support local businesses.
Tunde: And when the electricity goes off, please stay calm. Talk with your neighbour, share a torch, and look out for one another.
Adaeze: City people, we are the city. Let us build it well. That is City Talk for today.
Tunde: We will see you next time. Goodbye, my people."""),
}

# ---------- vocal songs: AI singers perform original lyrics ----------
# lines: (lyric, semitone contour for the line)
SONGS=[
 dict(file="song-city-dey-shine",style="afro",bpm=112,bars=20,voice=F_PRES,harmony=F_WARM,
      title="City Is Shining",
      verse=["Morning light is rising over the city",
             "Mothers are praying, fathers are working hard",
             "From the junction to the market, hear the people singing",
             "This is our moment, we are ready to start"],
      chorus=["The city is shining, shining, shining",
              "Your light and my light are joining",
              "The city is shining, shining, shining",
              "We are rising, this is our time"],
      adlib="Shine, shine, shine!"),
 dict(file="song-no-wahala",style="afro",bpm=104,bars=20,voice=M_PRES,harmony=M_RICH,
      title="No Worries",
      verse=["I wake in the morning and thank God for life",
             "I have little money, but my future is bright",
             "Trouble may come, but it will not stay",
             "We work with hope every single day"],
      chorus=["No worries, no worries",
              "We will make it, no worries",
              "No worries, no worries",
              "City people, we will succeed"],
      adlib="No worries at all!"),
 dict(file="song-palm-wine-evening",style="high",bpm=98,bars=16,voice=M_RICH,harmony=F_WARM,
      title="Palm Wine Evening",
      verse=["Evening breeze is blowing on the old town road",
             "The guitar is playing, let us rest from work",
             "Friends have gathered and laughter is flowing",
             "A sweet life grows slowly, day by day"],
      chorus=["Palm wine evening, golden and slow",
              "Dance with your people, let your heart glow",
              "Palm wine evening, music is flowing",
              "Where love is living, that is where we belong"],
      adlib="A sweet evening!"),
 dict(file="song-golden-guitar",style="high",bpm=92,bars=16,voice=F_WARM,harmony=F_PRES,
      title="Golden Guitar",
      verse=["Father's guitar still sings in the living room",
             "Mother's voice is sweet in the morning",
             "Old songs teach us where we came from",
             "Golden memories will never fade"],
      chorus=["Golden guitar, play for me",
              "Carry my heart to where love lives",
              "Golden guitar, sing for me",
              "Yesterday was sweet, tomorrow will be better"],
      adlib="Play it again!"),
 dict(file="song-wave-dey-move",style="piano",bpm=112,bars=20,voice=M_TRAF,harmony=F_PRES,
      title="The Wave Is Moving",
      verse=["We are outside tonight, the city is awake",
             "The bass is knocking, the whole street is dancing",
             "Raise your hands and feel the rhythm",
             "Joy is the promise we will keep"],
      chorus=["The wave is moving, moving, moving",
              "Everybody is dancing, dancing, dancing",
              "The wave is moving, moving, moving",
              "This is the street song, sing it with me"],
      adlib="Move, move, move!"),
 dict(file="song-outside-tonight",style="piano",bpm=108,bars=20,voice=F_PRES,harmony=F_WARM,
      title="Outside Tonight",
      verse=["Street lights are glowing, music is calling my name",
             "I am with my people and we came to dance",
             "The dance floor is full and joy is our aim",
             "Tonight in the city, everything feels new"],
      chorus=["Outside tonight, we are alive",
              "Feel the rhythm and move your body",
              "Outside tonight, the stars are shining",
              "City people, this is our time"],
      adlib="We are outside tonight!"),
]
CONTOUR=[0,1,2,1, 3,2,1,0, 0,1,2,3, 2,1,0,-1]

def sing_line(text,voice,out,target,semitones):
    raw=out+".raw.mp3"; tts(text,voice,raw,speed=95)
    dur=duration(raw); tempo=max(0.55,min(1.75,dur/target))
    pitch=2**(semitones/12)
    subprocess.run(["ffmpeg","-y","-v","error","-i",raw,"-af",
                    f"rubberband=tempo={tempo:.3f}:pitch={pitch:.4f}:formant=preserved:pitchq=quality,"
                    "acompressor=threshold=-18dB:ratio=3:attack=5:release=120,"
                    "aecho=0.85:0.7:55:0.08,aresample=44100",
                    "-ac","2",out],check=True)
    os.remove(raw)

def make_song(song):
    beat=60/song["bpm"]; bar=4*beat; bars=song["bars"]
    tr=backing(song["style"],bars,song["bpm"])
    back_wav=os.path.join(TMP,song["file"]+"-back.wav"); tr.write_wav(back_wav)
    lines=song["verse"]+song["chorus"]+song["chorus"]
    # vocals start after 2-bar intro; each line = 2 bars (16 lines max)
    inputs=[]; filters=[]; idx=1
    for i,line in enumerate(lines):
        if 2+i*2>=bars: break
        start=(2+i*2)*bar
        lead=os.path.join(TMP,f"{song['file']}-lead{i}.wav")
        sing_line(line,song["voice"],lead,bar*2-0.18,CONTOUR[i%len(CONTOUR)])
        inputs += ["-i",lead]
        filters.append(f"[{idx}:a]adelay={int(start*1000)}|{int(start*1000)},volume=1.55[v{idx}]"); idx+=1
        if i>=4:  # chorus harmonies + backing answers
            harm=os.path.join(TMP,f"{song['file']}-harm{i}.wav")
            sing_line(line,song["harmony"],harm,bar*2-0.18,CONTOUR[i%len(CONTOUR)]+3)
            inputs += ["-i",harm]
            filters.append(f"[{idx}:a]adelay={int(start*1000)}|{int(start*1000)},volume=0.32[v{idx}]"); idx+=1
    ad=os.path.join(TMP,song["file"]+"-adlib.wav")
    sing_line(song["adlib"],song["harmony"],ad,bar-0.2,4)
    inputs += ["-i",ad]
    filters.append(f"[{idx}:a]adelay={int((bars-2)*bar*1000)}|{int((bars-2)*bar*1000)},volume=1.05[v{idx}]"); idx+=1
    mix_inputs="[0:a]volume=0.58[back];"+";".join(filters)
    labels="[back]"+"".join(f"[v{i}]" for i in range(1,idx))
    mix_inputs+=f";{labels}amix=inputs={idx}:duration=first:dropout_transition=0,alimiter=limit=0.94[a]"
    tmp=os.path.join(TMP,song["file"]+"-mix.wav")
    subprocess.run(["ffmpeg","-y","-v","error","-i",back_wav]+inputs+
                   ["-filter_complex",mix_inputs,"-map","[a]",tmp],check=True)
    master(tmp,os.path.join(OUT,song["file"]+".mp3"),"128k")
    print("song",song["title"],round(duration(os.path.join(OUT,song['file']+'.mp3')),1),"s")

def main():
    jingle(os.path.join(TMP,"jingle-area.mp3"),[65,69,72,74,72,69])
    jingle(os.path.join(TMP,"jingle-highlife.mp3"),[67,71,74,71])
    jingle(os.path.join(TMP,"jingle-street.mp3"),[69,72,76,79,76])
    bed(os.path.join(TMP,"bed-talk.mp3"),root=53)
    bed(os.path.join(TMP,"bed-news.mp3"),root=50,bpm=92)
    bed(os.path.join(TMP,"bed-ad.mp3"),root=55,bpm=116)
    for name,voice,text,bedname in SEGMENTS:
        raw=os.path.join(TMP,name+"-voice.mp3"); tts(text,voice,raw)
        vol=0.28 if name.startswith("id-") else 0.10 if name.startswith("advert-") else 0.07
        mix_bed(raw,os.path.join(TMP,bedname+".mp3"),os.path.join(OUT,name+".mp3"),vol)
        print("segment",name)
    for name,(speakers,script) in SHOWS.items():
        sf=os.path.join(TMP,name+".txt")
        with open(sf,"w") as f:f.write(script)
        raw=os.path.join(TMP,name+"-voice.mp3")
        args=["/opt/hatch/bin/tts","synthesize-script","--script",sf,"--output",raw,"--speed","92"]
        for sp,v in speakers.items(): args += ["--speaker",f"{sp}={v}"]
        subprocess.run(args,check=True,capture_output=True)
        mix_bed(raw,os.path.join(TMP,"bed-talk.mp3"),os.path.join(OUT,name+".mp3"),0.04)
        print("show",name,round(duration(os.path.join(OUT,name+'.mp3')),1),"s")
    for song in SONGS: make_song(song)
    # remove old shop advert + instrumental songs: city radio only
    for old in ["advert-mart.mp3","song-area-shine.mp3","song-morning-market.mp3",
                "song-street-wave.mp3","podcast-market-talk.mp3"]:
        p=os.path.join(OUT,old)
        if os.path.exists(p): os.remove(p); print("removed",old)
    print("done")

if __name__=="__main__":
    import sys
    if "--songs-only" in sys.argv:
        for song in SONGS: make_song(song)
        for old in ["advert-mart.mp3","song-area-shine.mp3","song-morning-market.mp3",
                    "song-street-wave.mp3","podcast-market-talk.mp3"]:
            p=os.path.join(OUT,old)
            if os.path.exists(p): os.remove(p); print("removed",old)
    else:
        main()
