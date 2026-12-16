"""Original slow chamber cues: render with FluidSynth and FluidR3_GM; output bundled Ogg Vorbis."""
from mido import MidiFile,MidiTrack,Message,MetaMessage,bpm2tempo
import random,subprocess
from pathlib import Path
r=random.Random(319);out=Path('public/audio');out.mkdir(exist_ok=True)
for night in [False,True]:
 m=MidiFile(ticks_per_beat=480);ev=[[] for _ in range(4)];name='last-light' if not night else 'blackout';chords=[(50,57,62,65),(46,53,57,62),(48,55,60,64),(45,52,57,61),(43,50,58,62),(46,53,60,65),(45,52,59,64),(45,52,57,61)];mel=[[(0,69,1.4),(1.55,67,.5),(2.4,65,2)],[(.6,62,2.4)],[(.15,64,1.2),(1.85,67,.85),(3,69,1.65)],[(1.3,64,2)],[(0,65,1),(1.22,67,.75),(2.42,70,2.6)],[(.85,69,1.75),(3,65,1.25)],[(0,64,2.7),(3.25,62,.65)],[(.5,61,2.3)]]
 def note(c,t,n,d,v):
  tick=max(0,round(480*(t+r.uniform(-.022,.022))));ev[c].extend([(tick,Message('note_on',channel=c,note=n,velocity=v)),(tick+int(480*d),Message('note_off',channel=c,note=n,velocity=0))]);
 for bar in range(24):
  root,fifth,third,top=chords[bar%8];t=bar*4;shift=-5 if night else 0
  note(0,t,root+shift,3,39+r.randint(-4,4));note(0,t+.82,fifth+shift,2.45,32+r.randrange(6));note(0,t+1.62,third+shift,1.95,34);note(0,t+2.55,top+shift,1.3,30)
  for b,n,l in mel[bar%8]:
   if night and bar%2 and b>2:continue
   note(0 if bar<8 or night else 1,t+b,n+shift+(12 if bar>=16 and not night else 0),l,42+r.randrange(13))
  if bar>=3:note(2,t+.03,root-12+shift,3.87,32 if night else 40)
  if 8<=bar<22:
   note(3,t+.12,third+shift,3.76,32);note(3,t+.22,top+shift,3.6,25)
 for c,prog in enumerate([0,40,42,49]):
  tr=MidiTrack();m.tracks.append(tr);tr.append(MetaMessage('set_tempo',tempo=bpm2tempo(60 if night else 66)));tr.append(Message('program_change',channel=c,program=prog));tr.append(Message('control_change',channel=c,control=10,value=[57,74,47,68][c]));tr.append(Message('control_change',channel=c,control=91,value=66));prev=0
  for when,msg in sorted(ev[c],key=lambda a:a[0]):msg.time=when-prev;prev=when;tr.append(msg)
 m.save('/tmp/'+name+'.mid');subprocess.run(['fluidsynth','-ni','-g','.65','-F','/tmp/'+name+'.wav','-r','32000','/usr/share/sounds/sf2/FluidR3_GM.sf2','/tmp/'+name+'.mid'],check=True,stdout=subprocess.DEVNULL);subprocess.run(['ffmpeg','-loglevel','error','-y','-i','/tmp/'+name+'.wav','-af','lowpass=f=6100,loudnorm=I=-19:TP=-2:LRA=12','-ar','32000','-c:a','libvorbis','-q:a','4',str(out/(name+'.ogg'))],check=True)
