"""Browser interaction checks against a frozen static door editor bundle.

python project/ade/door-workflow-accessibility-test.py --dist DIST --evidence OUT
Optionally pass --chromium PATH and repeated --browser-arg ARG for a supplied
engine. Phone coverage is Chromium touch emulation, not Safari or VoiceOver.
Requests are fulfilled from DIST at /architecture/, including the real worker;
no application backend or development middleware runs.
"""
import argparse,json,tempfile
from pathlib import Path
from urllib.parse import unquote,urlparse
from playwright.sync_api import sync_playwright,expect

EVENT_PROBE = """(() => {
 window.reviewEvents=[];
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel',
  'lostpointercapture','click','input','change','focusin','keydown','scroll']) {
  document.addEventListener(type,event=>{
   const target=event.target;
   window.reviewEvents.push({type,at:performance.now(),id:target?.id||null,
    tag:target?.tagName||null,name:target?.getAttribute?.('aria-label')||target?.textContent?.slice(0,100),
    key:event.key,pointerType:event.pointerType,pointerId:event.pointerId,
    clientX:event.clientX,clientY:event.clientY,scrollY:window.scrollY,value:target?.value});
  },true);
 }
})();"""

DELAY_WORKER="""(() => {
 const add=Worker.prototype.addEventListener;
 Worker.prototype.addEventListener=function(type,listener,options){
  if(type!=='message')return add.call(this,type,listener,options);
  return add.call(this,type,event=>{
   if(!window.holdNextCompilerReply)return listener(event);
   window.holdNextCompilerReply=false;
   window.releaseHeldCompilerReply=()=>listener(event);
  },options);
 };
})();"""

def main():
 p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--evidence',type=Path,default=Path(tempfile.mkdtemp(prefix='door-accessibility-')));p.add_argument('--chromium');p.add_argument('--browser-arg',action='append',default=[]);args=p.parse_args();args.out=args.evidence;args.out.mkdir(parents=True,exist_ok=True)
 with sync_playwright() as pw:
  for mode,viewport in [('desktop',{'width':1440,'height':1000}),('phone-emulation',{'width':390,'height':844})]:
   b=pw.chromium.launch(executable_path=args.chromium,args=['--no-sandbox',*args.browser_arg])
   c=b.new_context(viewport=viewport,is_mobile=mode.startswith('phone'),has_touch=mode.startswith('phone'),device_scale_factor=1)
   requests=[];missing=[]
   def serve(route):
    url=route.request.url;parsed=urlparse(url);requests.append(url)
    path=unquote(parsed.path).removeprefix('/architecture/');file=(args.dist/path).resolve()
    if route.request.method=='GET' and url.startswith('http://localhost/architecture/') and not parsed.query and file.is_relative_to(args.dist.resolve()) and file.is_file():route.fulfill(path=file)
    else:missing.append(route.request.url);route.abort()
   c.route('**/*',serve);page=c.new_page();page.add_init_script(EVENT_PROBE);page.add_init_script(DELAY_WORKER);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto('http://localhost/architecture/door.html');expect(page.locator('#plan svg')).to_be_visible();expect(page.locator('#plan-caption')).to_contain_text('Kept browser draft')
   assert page.locator('h1').evaluate('n=>n.getBoundingClientRect().height')>10
   page.screenshot(path=str(args.out/f'{mode}-before.png'),full_page=True)
   saved=lambda:page.evaluate('localStorage.getItem("ovid-family-bath-door-session/1")')
   before=saved();base_svg=page.locator('#plan').inner_html();facts=page.locator('#door-facts').inner_text()
   assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'), 'Horizontal page overflow'
   # Named target supports Enter; explicit selection must leave visible focus.
   target=page.get_by_role('button',name='Select Family Bath door in plan')
   page.keyboard.press('Tab');expect(page.locator('#find-door')).to_be_focused()
   page.keyboard.press('Tab');expect(target).to_be_focused()
   target_size=target.bounding_box();assert target_size['width']>=43.99 and target_size['height']>=43.99, 'Named door target is below 44 CSS px'
   resize_targets={}
   if mode=='desktop':
    target_rect=lambda:target.evaluate('target => target.getBoundingClientRect().toJSON()')
    resize_targets['wide']=target_rect()
    page.set_viewport_size({'width':390,'height':viewport['height']})
    page.wait_for_function('''() => {
      const target = document.querySelector('.door-target').getBoundingClientRect();
      return target.width >= 43.99 && target.height >= 43.99;
    }''',timeout=2000)
    expect(target).to_be_focused()
    resize_targets['narrow']=target_rect()
    page.set_viewport_size(viewport)
    page.wait_for_function('''initial => {
      const target = document.querySelector('.door-target').getBoundingClientRect();
      return Math.abs(target.width - initial.width) < 0.1 && Math.abs(target.height - initial.height) < 0.1;
    }''',arg=resize_targets['wide'],timeout=2000)
    expect(target).to_be_focused()
    resize_targets['restored']=target_rect()
    assert saved()==before, 'Resizing wrote a draft'
   target.press('Enter')
   focus_select=page.evaluate('({id:document.activeElement.id,rect:document.activeElement.getBoundingClientRect().toJSON(),scrollY})')
   assert focus_select['id']=='door-heading'
   expect(page.get_by_role('status').filter(has_text='Family Bath door selected in plan. Section unavailable.')).to_be_visible()
   expect(page.get_by_role('heading',name='Section unavailable')).to_be_visible()
   assert 0 <= focus_select['rect']['top'] < viewport['height'] and focus_select['rect']['bottom'] <= viewport['height'], 'Plan selection left keyboard focus outside viewport'
   page.locator('#edit-position').click();expect(page.locator('#door-centre')).to_be_focused();page.locator('#door-centre').fill('5700');page.locator('#door-centre').press('Enter');expect(page.locator('#review-panel')).to_be_visible();expect(page.locator('#commit')).to_be_enabled();assert saved()==before
   assert page.locator('#door-facts').inner_text()==facts
   receipt=json.loads(page.locator('#receipt').text_content());assert receipt['transaction']['operations'][0]['centreMm']==5700
   assert receipt['transaction']['base']['revision']==0
   assert receipt['analysisTarget']['base']['revision']==1
   assert receipt['checks']['candidateSection']=='held' and receipt['checks']['technicalChecks']=='not-run'
   proposal=page.locator('#plan').inner_html();assert proposal!=base_svg
   focus_review=page.evaluate('({id:document.activeElement.id,rect:document.activeElement.getBoundingClientRect().toJSON()})')
   assert focus_review['id']=='review-heading'
   assert 0 <= focus_review['rect']['top'] < viewport['height'] and focus_review['rect']['bottom'] <= viewport['height'], 'Review left keyboard focus outside viewport'
   page.screenshot(path=str(args.out/f'{mode}-proposed5700.png'),full_page=True)
   page.screenshot(path=str(args.out/f'{mode}-review-viewport.png'))
   # Numeric change withdraws the earlier review immediately.
   page.locator('#door-centre').fill('5600');expect(page.locator('#review-panel')).to_be_hidden();expect(page.locator('#commit')).to_be_disabled();expect(page.locator('#export-proposal')).to_be_disabled();expect(page.locator('#receipt')).to_have_text('');assert saved()==before
   # Late response to an older intent must not revive it.
   page.evaluate('window.holdNextCompilerReply=true');page.locator('#review').click();page.wait_for_function('typeof window.releaseHeldCompilerReply==="function"');page.locator('#door-centre').fill('5700');page.locator('#review').click();expect(page.locator('#review-panel')).to_be_visible();latest=page.locator('#receipt').text_content();page.evaluate('window.releaseHeldCompilerReply()');assert page.locator('#receipt').text_content()==latest;assert saved()==before
   # Cancel and an accidental retap at the old Review coordinate must not commit.
   review_box=page.locator('#review').bounding_box();page.locator('#cancel').click();expect(page.locator('#review-panel')).to_be_hidden();assert saved()==before
   if review_box:
    x=review_box['x']+review_box['width']/2;y=review_box['y']+review_box['height']/2
    if 0<=x<viewport['width'] and 0<=y<viewport['height']:
     if mode.startswith('phone'):page.touchscreen.tap(x,y)
     else:page.mouse.click(x,y)
   assert saved()==before
   page.locator('#edit-position').click();page.locator('#door-centre').fill('3000');page.locator('#review').click();expect(page.locator('#error')).to_contain_text('opening');expect(page.locator('#review-panel')).to_be_hidden();assert saved()==before
   page.screenshot(path=str(args.out/f'{mode}-rejected3000.png'),full_page=True)
   page.locator('#cancel').click()
   # Drawing touches have selection semantics only. Real Chromium touchcancel and
   # touch-scroll are dispatched through its input subsystem, no application edits.
   target.scroll_into_view_if_needed();box=target.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
   if mode.startswith('phone'):
    cd=c.new_cdp_session(page)
    cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});cd.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]});assert saved()==before
    scroll_before=page.evaluate('scrollY');cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':max(20,y-140)}]});cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});assert saved()==before;scroll_after=page.evaluate('scrollY')
   else:scroll_before=page.evaluate('scrollY');page.mouse.wheel(0,140);scroll_after=page.evaluate('scrollY')
   # Full keyboard route through exact input, review, and explicit Keep.
   page.locator('#edit-position').press('Enter');expect(page.locator('#door-centre')).to_be_focused();page.locator('#door-centre').fill('5700');page.keyboard.press('Enter');expect(page.locator('#review-heading')).to_be_focused()
   steps=[]
   for _ in range(8):
    page.keyboard.press('Tab');steps.append(page.evaluate('({id:document.activeElement.id,tag:document.activeElement.tagName,text:document.activeElement.textContent?.slice(0,70),y:scrollY})'))
    if page.locator('#commit').evaluate('n=>n===document.activeElement'):break
   expect(page.locator('#commit')).to_be_focused();page.keyboard.press('Enter');expect(page.locator('#saved-position')).to_contain_text('5700');expect(page.locator('#plan-caption')).to_contain_text('Kept browser draft');assert saved()!=before
   # Duplicate coordinate tap after Keep cannot create a second history entry.
   kept=saved();assert json.loads(kept)['cursor']==1;page.locator('#edit-position').press('Enter');page.locator('#door-centre').fill('5700');page.keyboard.press('Enter');assert saved()==kept
   assert any('plan-worker' in request for request in requests), 'No real worker asset requested'
   assert not missing,missing
   assert all(url.startswith('http://localhost/architecture/') for url in requests), 'Request outside intended static subpath'
   events=page.evaluate('window.reviewEvents')
   if mode.startswith('phone'):
    assert any(event['type']=='pointercancel' for event in events), 'Touch cancellation was not observed'
    assert scroll_after!=scroll_before, 'Touch scroll did not move the page'
   result={'mode':mode,'browser':b.version,'focusAfterPlanSelection':focus_select,'focusAfterReview':focus_review,'keyboardReviewToKeep':steps,'targetBoundsAcrossResize':resize_targets,'scrollBefore':scroll_before,'scrollAfter':scroll_after,'requests':requests,'errors':errors,'receipt':receipt,'events':events,'assertions':'PASS: named target and review leave visible focus; desktop target retains size and focus through resize; pending unchanged; changed input withdraws review; late reply ignored; cancel/retap/rejection/touchcancel/scroll do not save; keyboard review+commit once'}
   (args.out/f'{mode}-events.json').write_text(json.dumps(result,indent=2));assert not errors,errors
   b.close();print('PASS',mode)
if __name__=='__main__':main()
