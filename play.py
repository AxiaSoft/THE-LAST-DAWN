"""Run the exported game locally, without installing a web framework."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import webbrowser

root = Path(__file__).resolve().parent
folder = root / 'game' if (root / 'game').is_dir() else root / 'dist'
if not (folder / 'index.html').exists():
    raise SystemExit('No built edition found. Run npm install and npm run build first.')
# Prefer a stable local origin so returning players retain their checkpoints.
for port in range(8030, 8040):
    try:
        server = ThreadingHTTPServer(('127.0.0.1', port), partial(SimpleHTTPRequestHandler, directory=str(folder)))
        break
    except OSError:
        continue
else:
    raise SystemExit('Local ports 8030–8039 are busy. Close an old game server and retry.')
url = f'http://127.0.0.1:{port}/'
print('THE LAST DAWN\nOpen', url, '\nKeep this window open. Press Ctrl+C to quit.', flush=True)
threading.Timer(.25, lambda: webbrowser.open(url)).start()
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
