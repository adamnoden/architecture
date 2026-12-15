"""Fresh Chrome-family private browser proof; no remote site or production write.
python reader-path.py PROOF_ROOT OUTPUT [BROWSER_PATH]
"""
import hashlib,json,sys,threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import unquote,urlsplit
from playwright.sync_api import sync_playwright,expect
proof,output=map(Path,sys.argv[1:3]);output.mkdir(parents=True,exist_ok=True)
binary=sys.argv[3] if len(sys.argv)>3 else '/tmp/chromium'
current=[proof/'on-site']
class Handler(SimpleHTTPRequestHandler):
 def translate_path(self,path):
  rel=unquote(urlsplit(path).path)
  if rel.startswith('/architecture/'):
   rel=rel[len('/architecture/'):]
  else: rel='__outside_base__'
  p=current[0]/rel
  if p.is_dir():p=p/'index.html'
  return str(p)
 def log_message(self,*args): pass
 def end_headers(self):
  self.send_header('Cache-Control','no-store')
  super().end_headers()
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}/architecture/'
results={'head':'fda670ed47e294da8ea867d44df5e65084cbd9ef','private':True,'productionAdmission':False,
 'inverseReceiptSHA256':hashlib.sha256((proof/'inverse-receipt.json').read_bytes()).hexdigest(),'checks':[]}
def check(name):results['checks'].append(name)
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,executable_path=binary,args=['--no-sandbox','--disable-dev-shm-usage'])
  context=browser.new_context(viewport={'width':1280,'height':900})
  page=context.new_page();results['browser']={'version':browser.version,'ua':page.evaluate('navigator.userAgent'),'binary':binary}
  page.goto(origin);page.get_by_role('link',name='Explore the house',exact=True).click()
  expect(page.locator('[data-study-room-use-preview="true"]')).to_have_count(1)
  expect(page.locator('[data-family-bath-preview="true"]')).to_have_count(1)
  check('candidate normal reader: home > Explore the house > one Study and one Family Bath entry')
  page.locator('[data-study-room-use-preview="true"]').click()
  expect(page.locator('h1')).to_have_text('Study room use');page.locator('#find-study').click()
  page.locator('#room-use').select_option('dry-reading-room');page.locator('#review').click()
  expect(page.locator('#commit')).to_be_enabled();page.locator('#commit').click()
  expect(page.locator('#plan-status')).to_have_attribute('data-mode','kept')
  expect(page.locator('#export')).to_be_enabled()
  page.wait_for_function('localStorage.getItem("ovid-room-use-draft/1") !== null')
  page.reload();expect(page.locator('#plan-status')).to_have_attribute('data-use','dry-reading-room')
  check('candidate Study real UI keep and reload survives')
  page.screenshot(path=str(output/'candidate-study.png'),full_page=True)
  raw=page.evaluate('localStorage.getItem("ovid-room-use-draft/1")');assert raw
  current[0]=proof/'off-site'
  # A live already-loaded editor has no runtime admission gate. Record, do not pretend revoked.
  page.locator('#find-study').click();page.locator('#room-use').select_option('study');page.locator('#review').click()
  expect(page.locator('#commit')).to_be_enabled();page.locator('#commit').click()
  expect(page.locator('#plan-status')).to_have_attribute('data-mode','kept')
  expect(page.locator('#plan-status')).to_have_attribute('data-use','study')
  results['openTabAfterInverse']='Already loaded Study tab can still review and save local drafts until reloaded; static inverse cannot revoke loaded JavaScript.'
  check('observed surviving old-tab Study controls after inverse')
  response=page.reload();assert response.status==404
  expect(page.locator('h1')).to_have_text('Error response')
  check('old Study tab reload returns404 after inverse')
  direct=context.new_page();assert direct.goto(origin+'room-use.html').status==404
  check('fresh direct Study route returns404 after inverse')
  reader=context.new_page();reader.goto(origin+'reference-house/')
  expect(reader.locator('[data-study-room-use-preview]')).to_have_count(0)
  expect(reader.locator('[data-family-bath-preview="true"]')).to_have_count(1)
  check('inverse reader Study entry absent, Family Bath entry retained')
  reader.locator('[data-family-bath-preview="true"]').click()
  expect(reader.locator('h1')).to_have_text('What if this door moved?')
  reader.locator('#find-door').click();reader.locator('#edit-position').click()
  reader.locator('#door-centre').fill('5700');reader.locator('#review').click()
  expect(reader.locator('#commit')).to_be_enabled();reader.locator('#commit').click()
  expect(reader.locator('#saved-position')).to_contain_text('5700')
  reader.reload();expect(reader.locator('#saved-position')).to_contain_text('5700')
  check('inverse Family Bath opens, saves5700 via UI and survives reload')
  reader.screenshot(path=str(output/'inverse-family-bath.png'),full_page=True)
  results['status']='PASS with explicit live-tab revocation limitation'
  browser.close()
except Exception as error:
 results['status']='FAIL';results['error']=repr(error);raise
finally:
 (output/'chrome-results.json').write_text(json.dumps(results,indent=2)+'\n');server.shutdown()
