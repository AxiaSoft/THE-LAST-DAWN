"""Serve the tested release, even after node_modules or dist has been cleaned.
Usage: python3 preview_game.py [--port 5173] [--host 0.0.0.0]
The release archive is the authoritative deployment; no Vite optimizer at first visit.
"""
import argparse,gzip,re,zipfile,mimetypes
from functools import lru_cache
from pathlib import Path
from urllib.parse import unquote,urlsplit
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
base=Path(__file__).resolve().parent
archive=zipfile.ZipFile(base/'The-Last-Letter.zip');prefix='The-Last-Letter/game/'
@lru_cache(maxsize=32)
def compressed(name):return gzip.compress(archive.read(prefix+name),compresslevel=5)
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):self.send_asset(True)
    def do_HEAD(self):self.send_asset(False)
    def send_asset(self,body):
        name=unquote(urlsplit(self.path).path).lstrip('/') or 'index.html'
        if '..' in name.split('/') or '\\' in name:return self.send_error(404)
        try:info=archive.getinfo(prefix+name)
        except KeyError:return self.send_error(404)
        typ={'.js':'text/javascript','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg'}.get(Path(name).suffix,mimetypes.guess_type(name)[0] or 'application/octet-stream');size=info.file_size;rg=self.headers.get('Range');start=0;end=size-1;status=200;encoded=False;data=None
        if rg:
            m=re.fullmatch(r'bytes=(\d*)-(\d*)',rg)
            if not m or not any(m.groups()):return self.send_error(416)
            a,b=m.groups();start=int(a) if a else max(0,size-int(b));end=min(int(b),size-1) if a and b else size-1
            if start>end or start>=size:self.send_response(416);self.send_header('Content-Range',f'bytes */{size}');self.end_headers();return
            status=206
        elif 'gzip' in self.headers.get('Accept-Encoding','') and name.endswith(('.js','.css','.html','.json','.glb')):
            data=compressed(name);encoded=True
        self.send_response(status);self.send_header('Content-Type',typ);self.send_header('Access-Control-Allow-Origin','*');self.send_header('Accept-Ranges','bytes');self.send_header('Vary','Accept-Encoding');self.send_header('Cache-Control','public, max-age=31536000, immutable' if re.search(r'-[A-Za-z0-9_-]{8}\.js$',name) else 'no-cache');
        if encoded:self.send_header('Content-Encoding','gzip')
        if status==206:self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length',str(len(data) if encoded else end-start+1));self.end_headers()
        if body:
            try:self.wfile.write(data if encoded else archive.read(info)[start:end+1])
            except (BrokenPipeError,ConnectionResetError):pass
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--host',default='0.0.0.0');p.add_argument('--port',type=int,default=5173);a=p.parse_args();s=ThreadingHTTPServer((a.host,a.port),Handler);print(f'The Last Letter release ready on port {a.port}',flush=True);s.serve_forever()
