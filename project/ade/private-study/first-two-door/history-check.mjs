import http from 'node:http'
import assert from 'node:assert/strict'

// Test-only instrumentation on a separate Puppeteer page. The caller
// changes and restores a disposable dependency while the page is away.
export async function historyCheck(p, origin, alter, log = () => {}) {
assert.match(origin, /^http:\/\/127\.0\.0\.1:[0-9]+$/)
const browser=p.browser()
const prior=[
  {
    "w": 975,
    "b": 3750,
    "c": 8610,
    "scene": "e672c97aef6b979cdb03f2efa72d91cc9e5dd676c626459914d671058c12f3b9",
    "raw": "fc454c7320e349db1dc5eae612bfd170be59f159b8fbba78bd9599d2cf72c008",
    "first": "b95ec024e981a52c7d97165b2514d33aaf60991c3c09195d72dbc193842c6589",
    "mat": "670b9c6c3eb3fad30cc0fae0e1ebbc3cd549d0e90528e7930f74fb87a1ae9ee6",
    "ground": "09211bfd74db64b6983ce58acdcfabca023f4fc539f0b2e696a4907f9cc5bbd2"
  },
  {
    "w": 975,
    "b": 3750,
    "c": 8537,
    "scene": "03e5aed45aeb0146969dd23334bb1e4134be069f527ea4ab71903ccc150b18b4",
    "raw": "4da77b0d4970cd767d14cb75e40735684a18b5d2fe30e9e84fb920bdcec814b0",
    "first": "5002436c9d5b0ff94777a0ed1aa266c1443c4a1a0e7eb71a737d1e9be6b5ff2d",
    "mat": "10032f40d8d9e67dbc05e24ead4a96714acf327f672ad3c020a63c4176e680f6",
    "ground": "09211bfd74db64b6983ce58acdcfabca023f4fc539f0b2e696a4907f9cc5bbd2"
  },
  {
    "w": 975,
    "b": 3951,
    "c": 8537,
    "scene": "81a507385804ec1e725f78ab8868695ca7d69c4275c1b70c896b3d048eb9961a",
    "raw": "e4ea4d37468b2cbcde697424a01a3d937b59f11c7e75471495b73a4b5514ec64",
    "first": "c1c420f3538d73e6018c5a5bf39c524ae12a179ea771be891f5630d62821e10f",
    "mat": "f7e9aa8444d9160b4b9c904279678502b7c3b0172e1d9c49295b7135c5299578",
    "ground": "09211bfd74db64b6983ce58acdcfabca023f4fc539f0b2e696a4907f9cc5bbd2"
  },
  {
    "w": 975,
    "b": 3951,
    "c": 8610,
    "scene": "383a1db649b555afa19388f00601e04cd5c5cf6bba2ef92b26a584e2b9fbc53b",
    "raw": "ae88dea262174c54ee00e9b3866d87dc94fc5257e31b0b79459ceb184b314932",
    "first": "3b946e287912a8bda84af4ddf787c6e3c5c00aea3609ed860001e77e569a14bb",
    "mat": "c63afa7e3ff231b56632033d272b17ff80e655f4fbbe882212e1acf84e286f32",
    "ground": "09211bfd74db64b6983ce58acdcfabca023f4fc539f0b2e696a4907f9cc5bbd2"
  }
]
const away=http.createServer((req,res)=>res.end('<!doctype html><title>Away</title>other document'))
await new Promise(r=>away.listen(0,'127.0.0.1',r))
const other='http://localhost:'+away.address().port
const tick=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
const session=await p.createCDPSession()
await session.send('Page.enable')
session.on('Page.backForwardCacheNotUsed',e=>log({miss:e.notRestoredExplanations.map(x=>x.reason)}))
p.on('response',r=>{if(r.url().startsWith(origin))log({path:r.url().slice(origin.length),status:r.status(),policy:r.headers()['cache-control']})})
await p.evaluateOnNewDocument(()=>{
 const $=id=>document.getElementById(id)
 window.uid=crypto.randomUUID();window.events=[];window.errors=[];window.framesSeen=0;window.responses={};window.commits=[]
 const orig=window.fetch
 window.fetch=async(...args)=>{
  const res=await orig(...args)
  if(!res.ok||!String(args[0]).includes('/plan?'))return res
  const txt=await res.clone().text(),v=JSON.parse(JSON.parse(txt).body),r=v.report
  responses[r.ticket]={n:r.version,w:v.meta.widthMm,c:v.meta.centreMm,b:v.meta.bedX,raw:r.rawDigest,scene:r.sceneDigest,first:v.meta.first,mat:r.matDigest,ground:v.meta.ground}
  if(!window.initial)window.initial=txt
  if(window.pauseNext){window.pauseNext=false;await new Promise(r=>window.releaseOld=r);window.oldReleased=true}
  return res
 }
 window.empty=()=>!window.visibleProof&&!window.sample&&!document.images.length&&!['warnings','joint','count','holdcount','holds','gap','bed','timing','calc','edited','planTitle'].some(k=>$(k)?.textContent)
 function inspect(at){
  if(!$('joint'))return
  const v=window.visibleProof
  if(!v){if(!empty())errors.push([at,'partial']);return}
  const r=responses[v.ticket]
  if(!r||!Object.keys(r).every(k=>v[k]===r[k])||v.b!==Number($('b').value)||v.c!==Number($('c').value)||
    v.w!==Number(document.querySelector('[aria-pressed=true]')?.textContent)||!$('count').textContent.includes('196')||document.images.length!==6||!$('holdcount').textContent.includes('5')||!$('joint').querySelector('svg')||window.sample&&window.sample.ticket!==v.ticket)errors.push([at,'stale',v.n])
  if(commits.at(-1)?.ticket!==v.ticket)commits.push({...v})
 }
  for(const k of ['pagehide','pageshow','freeze','resume'])addEventListener(k,e=>events.push({k,trusted:e.isTrusted,persisted:e.persisted,empty:empty(),frame:framesSeen}),true)
 document.addEventListener('DOMContentLoaded',()=>{
  if(!$('joint'))return
  new MutationObserver(()=>inspect('mutation')).observe(document.querySelector('main'),{subtree:true,childList:true,attributes:true})
  const frame=()=>{framesSeen++;inspect('frame');requestAnimationFrame(frame)};requestAnimationFrame(frame)
 })
})
const read=async tag=>{
 await p.waitForFunction(()=>window.sample!=null,{timeout:30000})
 const data=await p.evaluate(()=>({uid,errors,events,framesSeen,commits,v:visibleProof,overflow:document.documentElement.scrollWidth>innerWidth}))
 log({tag,...data})
 assert.deepEqual(data.errors,[]);assert.ok(!data.overflow)
 const v=data.v,match=prior.find(x=>x.w===v.w&&x.b===v.b&&x.c===v.c)
 assert.ok(match);for(const k of ['scene','raw','mat','first','ground'])assert.equal(v[k],match[k],k)
 return data
}
const input=async(id,value)=>{
 assert.ok(await p.evaluate((id,value)=>{const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}));return empty()},id,value))
}
async function trip(before,alter=()=>{}){
 await p.goto(other);await alter()
 await p.goBack({waitUntil:'domcontentloaded',timeout:9000})
 await tick()
 const state=await p.evaluate(()=>({uid,events,errors}))
 const persisted=state.events.at(-1)?.persisted===true
 log({back:state,persisted})
 assert.equal(state.uid===before.uid,persisted)
 assert.ok(state.events.at(-1).trusted&&state.events.at(-1).k==='pageshow')
 assert.ok(state.events.filter(e=>['resume','freeze','pageshow'].includes(e.k)).every(e=>e.empty))
 return persisted
}
try{
 log({chrome:await browser.version()})
 await p.setViewport({width:375,height:880});await p.goto(origin)
 const first=await read('initial')
 await input('c',8537);const a=await read('principal')
 await input('b',3951);const b=await read('both')
 const saved=await trip(b)
 let restored=await read('back')
 if(saved){assert.equal(restored.v.raw,b.v.raw);assert.ok(restored.v.n>b.v.n)}
 assert.notEqual(restored.v.ticket,b.v.ticket)
 await p.goForward({waitUntil:'domcontentloaded'});assert.ok(p.url().startsWith(other))
 await p.goBack({waitUntil:'domcontentloaded'});const forward=await read('forward-back')
 if(forward.uid===restored.uid){assert.ok(forward.events.at(-1).persisted);assert.ok(forward.events.at(-1).empty)}
 await p.reload()
 const reloaded=await read('hard reload')
 assert.notEqual(reloaded.uid,forward.uid);assert.equal(reloaded.events.at(-1).persisted,false)
 await p.click('#reset');await read('reset')
 // An actual earlier response is held until a different edit commits.
 await p.evaluate(()=>window.pauseNext=true)
 await input('b',3951);await p.waitForFunction(()=>!!window.releaseOld)
 await input('c',8537);const later=await read('later')
 await p.evaluate(()=>releaseOld());await tick();await new Promise(r=>setTimeout(r,180))
 const delivered=await read('old delivered');assert.deepEqual(delivered.commits,later.commits);assert.ok(await p.evaluate(()=>oldReleased))
 // Finish decoding the same draft only after change and Undo return to identical bytes.
 await p.evaluate(()=>{const f=Image.prototype.decode;Image.prototype.decode=async function(){Image.prototype.decode=f;await f.call(this);await new Promise(r=>window.finishOld=r);window.doneOld=true}})
 await input('b',3951);await p.waitForFunction(()=>!!window.finishOld)
 await input('b',3750);await read('intermediate')
 await p.click('#undo');const undo=await read('undo')
 assert.equal(undo.v.raw,later.v.raw);assert.notEqual(undo.v.ticket,later.v.ticket)
 await p.evaluate(()=>finishOld());await tick()
 assert.ok(await p.evaluate(()=>window.doneOld));assert.deepEqual((await read('late identical decode')).commits,undo.commits)
 // Navigate with a completed image deliberately held before commit.
 await p.evaluate(()=>{delete window.finishOld;const f=Image.prototype.decode;Image.prototype.decode=async function(){Image.prototype.decode=f;await f.call(this);await new Promise(r=>window.finishOld=r)}})
 await input('b',3750);await p.waitForFunction(()=>!!window.finishOld)
 const kept=await trip(undo);const pending=await read('pending return')
 if(kept){assert.equal(pending.v.b,3750);await p.evaluate(()=>finishOld());await tick();assert.deepEqual((await read('pending old decode')).commits,pending.commits)}
 // Replay real first response into a new generation-1 document.
 const old=await p.evaluate(()=>window.initial)
 const hook=await p.evaluateOnNewDocument(raw=>{const f=fetch;window.fetch=(url,...args)=>url.startsWith('/plan?')?Promise.resolve(new Response(raw)):f(url,...args)},old)
 await p.reload();await p.waitForFunction(()=>document.querySelector('#result').innerText.includes('connection'),{timeout:6000})
 assert.ok(await p.evaluate(()=>empty()&&!commits.length&&!errors.length));log({replayRefused:true})
 await p.removeScriptToEvaluateOnNewDocument(hook.identifier)
 await p.reload();await read('after replay')
 await p.click('#reset');await read('clean')
 await input('c',8537);const edit=await read('before drift')
 await p.goto(other)
 await alter()
 await p.goBack({waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>document.body.innerText.includes('source unavailable'))
 await tick()
 const after=await p.evaluate(()=>({
   empty:empty(),events,errors,commits,framesSeen,uid,
   status:performance.getEntriesByType('navigation')[0].responseStatus
 }))
 log({after})
 assert.ok(after.empty&&!after.errors.length&&after.events.at(-1).trusted)
 if(after.events.at(-1).persisted) {
   assert.equal(after.uid,edit.uid)
   assert.deepEqual(after.commits,edit.commits)
 } else {
   assert.notEqual(after.uid,edit.uid)
   assert.equal(after.status,503)
   assert.deepEqual(after.commits,[])
 }
 console.log('back, pending, drift persisted:',saved,kept,after.events.at(-1).persisted)
}finally{away.close()}
}
