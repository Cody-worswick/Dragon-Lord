"""Serve the editor on this device only. The HTML also works when opened directly."""
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
import sys
file=Path(__file__).with_name('Dragon-Lord-Anatomy-Studio.html')
class App(BaseHTTPRequestHandler):
 def do_GET(self):
  path=urlsplit(self.path).path
  if path in ('/','/'+file.name):
   source,mime=file,'text/html; charset=utf-8'
  elif path in ('/Hip-comparison.png','/Shoulder-comparison.png','/Fin-comparison.png'):
   source,mime=file.with_name(path[1:]),'image/png'
  else:return self.send_error(404)
  data=source.read_bytes()
  self.send_response(200)
  self.send_header('Content-Type',mime)
  self.send_header('Content-Length',str(len(data)))
  self.send_header('Cache-Control','no-store')
  self.end_headers()
  self.wfile.write(data)
with ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else 57336),App) as s:
 print('http://127.0.0.1:%d/%s'%(s.server_port,file.name),flush=True)
 s.serve_forever()
