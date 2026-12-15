"""Real Chrome same-origin Study withdrawal/readmission; never contacts production."""
import argparse, hashlib, http.server, json, shutil, tempfile, threading
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
p=argparse.ArgumentParser();p.add_argument('--candidate',type=Path,required=True);p.add_argument('--inverse',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
S='ovid-room-use-draft/1';D='ovid-family-bath-door-session/1'
receipt=json.loads(a.receipt.read_text());assert receipt['head']=='fda670ed47e294da8ea867d44df5e65084cbd9ef'
for relative,expected in receipt['stagePins'].items():
 assert hashlib.sha256((a.candidate/relative).read_bytes()).hexdigest()==expected
 assert not (a.inverse/relative).exists()
bath_pins={key:value for key,value in receipt['before'].items() if key=='door.html' or key.startswith('assets/ade-door/')}
assert len(bath_pins)==4
for relative,expected in bath_pins.items():
 for site in (a.candidate,a.inverse):assert hashlib.sha256((site/relative).read_bytes()).hexdigest()==expected

active=a.candidate.resolve()
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):super().__init__(*args,directory=str(active.parent),**kw)
 def translate_path(self,path):
  path=path.split('?',1)[0]
  if not path.startswith('/architecture/'):return str(active/'__missing__')
  return str(active/path[len('/architecture/'):])
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_port}/architecture/'
def raw(page,key):return page.evaluate('(k)=>localStorage.getItem(k)',key)
def digest(value):return hashlib.sha256(value.encode()).hexdigest()
def door_save(page,centre):
 page.locator('#edit-position').click();page.locator('#door-centre').fill(str(centre));page.locator('#review').click();expect(page.locator('#commit')).to_be_enabled();page.locator('#commit').click();page.wait_for_function('(k)=>localStorage.getItem(k)!==null',arg=D);expect(page.locator('#saved-position')).to_contain_text(str(centre));return raw(page,D)
checks=[]
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox']);context=browser.new_context(service_workers='block');study=context.new_page();door=context.new_page()
  study.goto(origin+'room-use.html');expect(study.locator('#plan svg')).to_be_visible();study.locator('#find-study').click();study.locator('#room-use').select_option('dry-reading-room');study.locator('#review').click();expect(study.locator('#commit')).to_be_enabled();study.locator('#commit').click();expect(study.locator('#plan-status')).to_have_attribute('data-mode','kept');study_raw=raw(study,S)
  study.reload();expect(study.locator('#plan-status')).to_have_attribute('data-use','dry-reading-room');assert raw(study,S)==study_raw;checks.append('real-study-keep-and-reload')
  door.goto(origin+'door.html');expect(door.locator('#plan svg')).to_be_visible();door_raw=door_save(door,5700);assert raw(door,S)==study_raw;checks.append('family-bath-save-does-not-write-study-key')
  # A loaded tab remains resident. Preserve it separately while checking cold routes.
  resident=context.new_page();resident.goto(origin+'room-use.html');expect(resident.locator('#plan svg')).to_be_visible();active=a.inverse.resolve()
  cold=context.new_page();assert cold.goto(origin+'room-use.html').status==404;assert raw(cold,S)==study_raw;assert raw(cold,D)==door_raw;checks.append('rollback-direct404-preserves-both-byte-strings')
  assert study.reload().status==404;assert raw(study,S)==study_raw;checks.append('rollback-reload404-preserves-study-history')
  assert resident.locator('#plan svg').count()==1;checks.append('already-open-study-stays-resident-until-reload')
  door.reload();expect(door.locator('#saved-position')).to_contain_text('5700');assert raw(door,D)==door_raw;door_new=door_save(door,5800);door.reload();expect(door.locator('#saved-position')).to_contain_text('5800');assert raw(door,S)==study_raw;assert raw(door,D)==door_new;checks.append('family-bath-keep-and-reload-during-rollback')
  active=a.candidate.resolve();study.goto(origin+'room-use.html');expect(study.locator('#plan-status')).to_have_attribute('data-mode','kept');expect(study.locator('#plan-status')).to_have_attribute('data-use','dry-reading-room');assert raw(study,S)==study_raw;assert raw(study,D)==door_new;checks.append('same-revision-readmission-restores-study-byte-identically')
  study.locator('#draft-undo').click();expect(study.locator('#plan-status')).to_have_attribute('data-use','study');study.locator('#draft-redo').click();expect(study.locator('#plan-status')).to_have_attribute('data-use','dry-reading-room');assert raw(study,D)==door_new;checks.append('study-undo-redo-history-survives-without-touching-family-bath')
  study.screenshot(path=str(a.out/'readmitted-study.png'));door.screenshot(path=str(a.out/'family-bath-after-rollback.png'))
  # Independent profile falsifier: static withdrawal cannot revoke resident code.
  independent=browser.new_context(service_workers='block');old=independent.new_page();old.goto(origin+'room-use.html');expect(old.locator('#plan svg')).to_be_visible();old.locator('#find-study').click();active=a.inverse.resolve();old.locator('#room-use').select_option('dry-reading-room');old.locator('#review').click();expect(old.locator('#commit')).to_be_enabled();old.locator('#commit').click();expect(old.locator('#plan-status')).to_have_attribute('data-mode','kept');assert raw(old,S) is not None;assert old.reload().status==404;checks.append('separate-profile-resident-tab-can-still-save-during-withdrawal');independent.close()
  # Corrupt only the saved revision as an adverse fixture, not the release head.
  active=a.candidate.resolve();stale=json.loads(study_raw);stale['sourceRevision']='0'*64;stale_raw=json.dumps(stale);study.evaluate('([k,v])=>localStorage.setItem(k,v)',[S,stale_raw]);study.reload();expect(study.locator('#draft-status')).to_contain_text('could not be verified');assert raw(study,S)==stale_raw;assert raw(study,D)==door_new;expect(study.locator('#export')).to_be_disabled();checks.append('stale-saved-source-held-without-overwriting-either-namespace')
  result={'head':'fda670ed47e294da8ea867d44df5e65084cbd9ef','chrome':browser.version,'stagePins':receipt['stagePins'],'familyBathPins':bath_pins,'inverseReceiptSha256':hashlib.sha256(a.receipt.read_bytes()).hexdigest(),'checks':checks,'study_checkpoint_sha256':digest(study_raw),'family_bath_before_sha256':digest(door_raw),'family_bath_after_sha256':digest(door_new),'limit':'Same-revision readmission. A changed sourceRevision rejects stale Study history without overwriting it. Resident loaded tabs remain usable until reload.'};(a.out/'results.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2));browser.close()
finally:server.shutdown()
