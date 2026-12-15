from pathlib import Path
import hashlib,http.server,json,threading
from playwright.sync_api import sync_playwright,expect
base=Path('/workspace/scratch/80d276af2f8c');proof=base/'inverse-proof';out=base/'break-evidence';active=proof/'on-site';requests=[]
class Handler(http.server.BaseHTTPRequestHandler):
 def do_GET(self):
  relative=self.path.split('?',1)[0].removeprefix('/architecture/');path=active/relative
  if path.is_dir():path=path/'index.html'
  present=path.is_file();data=path.read_bytes() if present else b'<h1>404</h1>'
  etag='"'+hashlib.sha256(data).hexdigest()+'"';status=200 if present else 404
  if present and self.headers.get('If-None-Match')==etag:status=304;data=b''
  requests.append({'path':self.path,'site':active.name,'status':status,'requestCacheControl':self.headers.get('Cache-Control'),'ifNoneMatch':self.headers.get('If-None-Match')})
  self.send_response(status);self.send_header('Cache-Control','public, max-age=600');self.send_header('ETag',etag)
  self.send_header('Content-Type','text/javascript' if path.suffix=='.js' else 'text/css' if path.suffix=='.css' else 'text/html');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/architecture/room-use.html';events=[];checks=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox']);ctx=browser.new_context(service_workers='block');old=ctx.new_page();old.goto(url);expect(old.locator('#plan svg')).to_be_visible();active=proof/'off-site';old.locator('#find-study').click();old.locator('#room-use').select_option('dry-reading-room');old.locator('#review').click();expect(old.locator('#commit')).to_be_enabled();old.locator('#commit').click();expect(old.locator('#plan-status')).to_have_attribute('data-mode','kept');checks.append({'test':'resident tab saves after withdrawal','result':'pass'})
  page=ctx.new_page();cdp=ctx.new_cdp_session(page);cdp.send('Network.enable');cdp.on('Network.responseReceived',lambda e:events.append({'url':e['response']['url'],'status':e['response']['status'],'fromDiskCache':e['response'].get('fromDiskCache',False),'type':e['type']}));before=len(requests);r=page.goto(url);page.wait_for_timeout(400);normal={'status':r.status,'planVisible':page.locator('#plan svg').count()==1,'serverRequests':len(requests)-before};checks.append({'test':'same-context new-tab direct navigation after withdrawal','result':normal});page.locator('#find-study').click();page.locator('#room-use').select_option('study');page.locator('#review').click();expect(page.locator('#commit')).to_be_enabled();page.locator('#commit').click();expect(page.locator('#plan-status')).to_have_attribute('data-use','study');checks.append({'test':'cached NEW tab can still review and save after withdrawal','result':'pass'})
  before=len(requests);r=page.reload();page.wait_for_timeout(100);checks.append({'test':'ordinary reload after withdrawal','result':{'status':r.status,'planVisible':page.locator('#plan svg').count()==1,'serverRequests':len(requests)-before}})
  cdp.send('Network.setCacheDisabled',{'cacheDisabled':True});r=page.reload();checks.append({'test':'hard/cache-disabled reload after withdrawal','result':{'status':r.status,'planVisible':page.locator('#plan svg').count()==1}})
  fresh=browser.new_context(service_workers='block');cold=fresh.new_page();r=cold.goto(url);checks.append({'test':'fresh profile direct navigation after withdrawal','result':{'status':r.status,'planVisible':cold.locator('#plan svg').count()==1}});fresh.close()
  # Warm the normal Reference House reader route independently, then swap output.
  active=proof/'on-site';reader_ctx=browser.new_context(service_workers='block');reader=reader_ctx.new_page();reader.goto(url.replace('room-use.html','reference-house/'));expect(reader.locator('[data-study-room-use-preview]')).to_have_count(1);reader.locator('[data-study-room-use-preview]').click();expect(reader.locator('#plan svg')).to_be_visible();active=proof/'off-site';reader2=reader_ctx.new_page();before=len(requests);r=reader2.goto(url.replace('room-use.html','reference-house/'));expect(reader2.locator('[data-study-room-use-preview]')).to_have_count(1);reader2.locator('[data-study-room-use-preview]').click();expect(reader2.locator('#plan svg')).to_be_visible();checks.append({'test':'cached normal reader still has Study link and opens working cached Study after inverse','result':{'readerStatus':r.status,'serverRequests':len(requests)-before,'planVisible':True}});reader_ctx.close()
  # The on server was the exact three-byte candidate and inverse lacks those files.
  rec=json.loads((proof/'inverse-receipt.json').read_text())
  for name,digest in rec['stagePins'].items():assert hashlib.sha256((proof/'on-site'/name).read_bytes()).hexdigest()==digest;assert not (proof/'off-site'/name).exists()
  result={'head':rec['head'],'chrome':browser.version,'headers':'public, max-age=600; SHA256 ETag','checks':checks,'httpRequests':requests,'cdpResponses':events,'scope':'Private same-origin static server, no network routing interception; real HTTP cache enabled. Static inverse cannot revoke resident or cached candidate.'}
  (out/'http-cache-break.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));browser.close()
finally:server.shutdown()
