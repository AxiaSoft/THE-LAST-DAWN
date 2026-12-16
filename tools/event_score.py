"""Ten independently composed chamber cues. Requires mido, fluidsynth, ffmpeg & FluidR3_GM.
Durations, rests, melodic contours, harmony, meter and instrumentation vary by dramatic beat.
The four-note school motif is quoted, rather than reusing the title recording in the campaign.
"""
from mido import MidiFile,MidiTrack,Message,MetaMessage,bpm2tempo
from pathlib import Path
import tempfile, subprocess, random,math
# name: bpm,meter, instruments (lead,comp,bass,colour), roots, qualities, phrase motifs.
scores={
 'sealed-envelope':(63,3,[46,0,42,89],[50,46,53,48,43,46,45,50],['m','M','M','M','m','M','M','m'],[[0,7,10],[9,5],[3,2,0],[],[7,12],[10,9,5],[2,1],[0]]),
 'empty-route':(68,4,[24,4,43,71],[45,41,48,43,38,41,40,45],['m','M','M','M','m','M','M','m'],[[7,3],[2,0],[],[7,9,7],[3,5,7],[5],[2,1],[0]]),
 'first-siren':(89,4,[42,48,32,60],[38,38,39,38,34,36,33,38],['m','m','M','m','M','m','M','m'],[[0,1],[7,6],[1,0],[6],[5,3],[2],[1,0],[0]]),
 'switchboard':(111,4,[48,45,43,47],[38,38,34,36,38,41,33,38],['m','m','M','m','m','M','M','m'],[[0,7,0,3],[2,0,7],[3,2,0],[5,7],[0,7,12,10],[9,7],[1,7,1],[0]]),
 'paper-wheels':(76,3,[8,24,42,73],[55,50,52,48,45,48,50,55],['M','M','m','M','m','M','M','M'],[[7,9,12],[11,7],[4,2,0],[2],[4,7],[5,4,2],[2],[0]]),
 'house-key':(49,3,[42,0,43,44],[50,46,43,45,50,41,45,50],['m','M','m','M','m','M','M','m'],[[7],[5,3],[],[2],[7,10],[5,3],[1],[0]]),
 'last-stop':(65,4,[71,0,42,48],[40,36,38,35,40,43,38,35],['m','M','M','M','m','M','M','M'],[[7,5,3],[2],[0,2],[],[7,10],[9,5],[2,0],[1]]),
 'open-register':(75,3,[40,0,42,46],[50,55,47,43,52,45,50,50],['M','M','m','M','m','M','M','M'],[[4,7,12],[11,9],[7,4],[2],[4,7,9],[7,2],[4,2],[0]]),
 'vacant-seat':(46,4,[0,42,43,49],[45,41,38,40,45,41,40,45],['m','M','m','M','m','M','M','m'],[[7],[3,2],[],[1],[5],[3],[],[0]]),
 'eastbound':(62,3,[21,24,42,73],[48,43,45,41,38,41,43,48],['M','M','m','M','m','M','M','M'],[[7,4],[2],[0,4,7],[],[5,2],[4],[2,7],[0]])}
folder=Path('public/audio');folder.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
 for num,(name,(bpm,meter,program,roots,qual,phrase)) in enumerate(scores.items()):
  seed=random.Random(402+num);m=MidiFile(ticks_per_beat=480);ev=[[] for _ in range(4)];urgent=name in ('first-siren','switchboard');bare=name in ('vacant-seat','house-key');title=name=='sealed-envelope'
  def note(ch,t,p,d,vel):
   n=max(0,int((t+seed.uniform(-.014,.014))*480));e=n+max(1,int(d*480));ev[ch]+=[(n,Message('note_on',channel=ch,note=p,velocity=max(9,min(90,vel)))),(e,Message('note_off',channel=ch,note=p,velocity=0))]
  for bar in range(16):
   h=bar%8;t=bar*meter;root=roots[h];third=3 if qual[h]=='m' else 4;ch=[root,root+7,root+12,root+12+third];mot=phrase[h];lead=roots[0]+(12 if urgent or bare else 19);lead=roots[0]+12 if not title else roots[0]+24
   if mot:
    for i,p in enumerate(mot):
     start=t+(0 if urgent else .12)+i*meter/len(mot);note(0,start,lead+p,meter/len(mot)*(.66 if urgent else .91), (61 if urgent else 47)+seed.randint(-7,5)+(3 if bar>7 else 0))
   if urgent:
    for i in range(meter*2):note(1,t+i*.5,ch[[0,1,2,1,0,3,1,2][i]],.27,44+(11 if i%4==0 else 0))
    note(3,t,root-12,.48,50);note(3,t+2.5,root-5,.33,40)
   elif bare:
    note(1,t+.18,root+7,meter*.82,29);note(1,t+.24,root+12+third,meter*.78,25)
   else:
    for i in range(meter):note(1,t+i+.06,ch[(i+(0 if bar%2==0 else 1))%4],1.28,35+seed.randint(-4,6))
   if bar%2==0 or not bare:note(2,t+.05,root-12,meter*(.87 if not urgent else .63),39 if not urgent else 51)
   if bar>=8 and not urgent and bar%3!=1:note(3,t+.75,ch[3],meter-.9,27)
  for c,pr in enumerate(program):
   track=MidiTrack();m.tracks.append(track);track.append(MetaMessage('set_tempo',tempo=bpm2tempo(bpm)));track.append(Message('program_change',channel=c,program=pr));track.append(Message('control_change',channel=c,control=10,value=[61,48,68,81][c]));track.append(Message('control_change',channel=c,control=91,value=58 if urgent else 72));prev=0
   for when,msg in sorted(ev[c],key=lambda v:v[0]):msg.time=when-prev;prev=when;track.append(msg)
  mid=f'{tmp}/cue.mid';wav=f'{tmp}/cue.wav';m.save(mid);subprocess.run(['fluidsynth','-ni','-g','.64','-F',wav,'-r','32000','/usr/share/sounds/sf2/FluidR3_GM.sf2',mid],stdout=subprocess.DEVNULL,check=True);subprocess.run(['ffmpeg','-loglevel','error','-y','-i',wav,'-af','highpass=f=36,lowpass=f=7400,loudnorm=I=-20:TP=-2:LRA=11','-ar','32000','-codec:a','libmp3lame','-b:a','96k',str(folder/(name+'.mp3'))],check=True);print(name,flush=True)
