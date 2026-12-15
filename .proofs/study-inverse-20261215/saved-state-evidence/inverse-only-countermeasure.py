"""Negative private fixture: even an off-route tombstone+no-store is unseen by cached/resident code."""
from pathlib import Path
import hashlib,http.server,json,threading
from playwright.sync_api import sync_playwright,expect
base=Path('/workspace/scratch/80d276af2f8c');site=base/'inverse-proof/on-site';off=False;requests=[]
class Handler(http.server.BaseHTTPRequestHandler):
 def do_GET(self):
  relative=self.path.split('?',1)[0].removeprefix('/architecture/');path=site/relative
  if path.is_dir():path=path/'index.html'
  tombstone=off and relative=='room-use.html';data=b'<h1>Study withdrawn</h1>' if tombstone else path.read_bytes() if path.is_file() else b'404'
  self.send_response(200 if tombstone or path.is_file() else 404)
  self.send_header('Cache-Control','no-store, no-cache, max-age=0' if off else 'public, max-age=600')
  # Stronger than the current static artifact can express, cache only; never storage.
  if off:self.send_header('Clear-Site-Data','"cache"')
  self.send_header('ETag','"'+hashlib.sha256(data).hexdigest()+'"')
  self.send_header('Content-Type','text/javascript' if path.suffix=='.js' else 'text/css' if path.suffix=='.css' else 'text/html');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);requests.append({'path':self.path,'off':off,'tombstone':tombstone})
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/architecture/room-use.html'
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox']);ctx=browser.new_context(service_workers='block');resident=ctx.new_page();resident.goto(url);expect(resident.locator('#plan svg')).to_be_visible();off=True;before=len(requests)
  cached=ctx.new_page();cached.goto(url);expect(cached.locator('#plan svg')).to_be_visible();assert len(requests)==before
  cached.locator('#find-study').click();cached.locator('#room-use').select_option('dry-reading-room');cached.locator('#review').click();expect(cached.locator('#commit')).to_be_enabled();cached.locator('#commit').click();expect(cached.locator('#plan-status')).to_have_attribute('data-mode','kept');assert len(requests)==before
  fresh=browser.new_context(service_workers='block');cold=fresh.new_page();cold.goto(url);expect(cold.locator('h1')).to_have_text('Study withdrawn')
  # Tombstone delivery to another context cannot reach the original resident tab.
  resident.locator('#restore').click();expect(resident.locator('#plan-status')).to_have_attribute('data-use','dry-reading-room');assert resident.locator('#plan svg').count()==1
  result={'head':'fda670ed47e294da8ea867d44df5e65084cbd9ef','chrome':browser.version,'countermeasure':'Off route tombstone plus no-store/no-cache/max-age0 and Clear-Site-Data cache header in private fixture; stronger than current static artifact contract','cached_new_tab_still_opens_and_saves':True,'off_requests_from_cached_tab':0,'fresh_profile_receives_tombstone':True,'resident_stays_usable':True,'storage_clear_not_attempted':True,'decision':'NO inverse-only static change can guarantee immediate removal in cached/resident contexts. Already running code has no revocation fetch or message channel.'};(base/'saved-state-evidence/inverse-only-countermeasure.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));browser.close()
finally:server.shutdown()
