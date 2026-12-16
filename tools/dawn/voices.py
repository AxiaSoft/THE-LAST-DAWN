import os,sys,json,wave,subprocess
from piper_tts import PiperVoice,SynthesisConfig
import onnxruntime as ort
old=ort.InferenceSession
def session(*args,**kw):
 opt=ort.SessionOptions();opt.intra_op_num_threads=2;opt.inter_op_num_threads=1;kw['sess_options']=opt;return old(*args,**kw)
ort.InferenceSession=session
lang=sys.argv[1];items=json.load(open('src/dawn-lines.json'));os.makedirs('public/audio/'+lang,exist_ok=True)
for role in ['Leila','Arman','Navid','Nika','Kiarash','Sami','Roya','Officer']:
 voice=PiperVoice.load('/tmp/voices/'+('en-' if lang=='en' else '')+{'Nika':'leila','Kiarash':'arman','Roya':'leila','Sami':'arman','Officer':'navid'}.get(role,role.lower())+'.onnx');
 for key,(speaker,fa,en) in items.items():
  if speaker!=role:continue
  dest='public/audio/'+lang+'/'+key+'.mp3'
  if os.path.exists(dest):continue
  fname='/tmp/voices/'+lang+'.wav'
  with wave.open(fname,'wb') as w:voice.synthesize_wav(fa if lang=='fa' else en,w,syn_config=SynthesisConfig(length_scale=.96 if role=='Nika' else 1.03))
  subprocess.run(['ffmpeg','-loglevel','error','-y','-i',fname,'-af','asetrate=24850,aresample=22050,atempo=0.93,highpass=f=90,alimiter=limit=0.93' if role=='Nika' else {'Kiarash':'asetrate=18900,aresample=22050,atempo=1.10,highpass=f=95,acompressor=ratio=3','Sami':'asetrate=26800,aresample=22050,atempo=0.86','Roya':'highpass=f=210,lowpass=f=3300,aecho=0.8:0.35:52:0.18','Officer':'highpass=f=450,lowpass=f=2800'}.get(role,'highpass=f=65,alimiter=limit=0.93'),'-b:a','64k',dest],check=True)
 print(lang,role,'complete',flush=True)
