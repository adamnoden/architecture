import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { readdirSync,readFileSync,writeFileSync,mkdirSync } from 'node:fs'
import { join,resolve } from 'node:path'
import puppeteer from 'puppeteer'
// Usage: node persistent-joined-wall-history-browser-replay.mjs <build-dir> <evidence-dir> <source-label> [prior-portable-file]
// Select an installed Chrome using PUPPETEER_EXECUTABLE_PATH.
const [input,out,sourceCommit,stalePortable]=process.argv.slice(2);assert.ok(input&&out&&sourceCommit);const root=resolve(input)
mkdirSync(out,{recursive:true})
const hash=b=>createHash('sha256').update(b).digest('hex'),files=new Map()
for(const f of readdirSync(root,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())){const path=join(f.parentPath,f.name);files.set('/architecture'+path.slice(root.length),readFileSync(path))}
const products=Object.fromEntries([...files].map(([k,v])=>[k,hash(v)]));const route='/architecture/persistent-joined-wall.html';assert.ok(files.has(route))
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'}
const server=createServer((req,res)=>{if(req.url==='/away'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'public, max-age=60'});return res.end('<!doctype html><title>Navigation control</title><p>Navigation control, no editor</p>')}if(!files.has(req.url))return res.writeHead(404).end();res.writeHead(200,{'Cache-Control':'public, max-age=60','Content-Type':mime[req.url.slice(req.url.lastIndexOf('.'))]||'application/octet-stream'}).end(files.get(req.url))})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const origin='http://127.0.0.1:'+server.address().port,url=origin+route,key='ovid-joined-wall-draft/1'
const txt=(p,id)=>p.$eval('#'+id,x=>x.textContent),raw=p=>p.evaluate(k=>localStorage.getItem(k),key),receipt=p=>txt(p,'receipt').then(JSON.parse),doc=p=>txt(p,'native-document')
const history=p=>p.$eval('#history',x=>({...x.dataset})),state=p=>p.$eval('#checkpoint',x=>x.dataset.state)
const logs=[],notUsed=[],errors=[];const log=(label,result)=>{logs.push({label,...result});console.log(label,JSON.stringify(result))}
const complete=async(p,coordinate)=>{await p.waitForFunction(expected=>{const status=document.querySelector('#analysis-status'),text=document.querySelector('#receipt').textContent;if(status?.dataset.state!=='complete'||!text)return false;try{const r=JSON.parse(text);return r.timeline[r.cursor]===expected}catch{return false}},{polling:25,timeout:30000},coordinate);const r=await receipt(p);assert.equal(r.documentHash,hash(await doc(p)));return r}
const restore=async(p,coordinate)=>{await p.bringToFront();await p.click('#restore');return complete(p,coordinate)}
const open=async(context,coordinate=1200,hasSaved=false)=>{const p=await context.newPage();await p.setViewport({width:1440,height:1000});p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));
 await p.evaluateOnNewDocument(()=>{window.navIdentity=crypto.randomUUID();window.lifecycle=[];window.addEventListener('pageshow',e=>window.lifecycle.push({type:'pageshow',persisted:e.persisted,isTrusted:e.isTrusted}));window.addEventListener('pagehide',e=>window.lifecycle.push({type:'pagehide',persisted:e.persisted,isTrusted:e.isTrusted}));})
 const cdp=await p.createCDPSession();await cdp.send('Page.enable');cdp.on('Page.backForwardCacheNotUsed',e=>{notUsed.push(e);console.log('BFCache-not-used',JSON.stringify(e))})
 await p.goto(url);if(hasSaved){await p.waitForSelector('#checkpoint[data-state="restore-required"]');await restore(p,coordinate)}else await complete(p,coordinate);return p}
const inputCoord=async(p,value)=>{await p.bringToFront();await p.click('#coordinate',{clickCount:3});await p.keyboard.down('Control');await p.keyboard.press('a');await p.keyboard.up('Control');await p.type('#coordinate',String(value));await p.click('#apply')}
const move=async(p,y)=>{await inputCoord(p,y);return complete(p,y)}
const action=async(p,id,y)=>{await p.bringToFront();await p.waitForSelector('#'+id+':enabled');await p.click('#'+id);return complete(p,y)}
const save=async p=>{const old=await raw(p);await p.bringToFront();await p.waitForSelector('#save:enabled');await p.click('#save');await p.waitForFunction((k,o)=>{const v=localStorage.getItem(k);return v&&v!==o},{polling:25},key,old);await p.waitForSelector('#checkpoint[data-state="saved"]');return raw(p)}
const checkPersist=async(p,y,cursor,expectedNative,expectedRaw,candidateId)=>{const r=await complete(p,y),h=await history(p);assert.equal(await doc(p),expectedNative);assert.equal(await raw(p),expectedRaw);assert.equal(r.candidateId,candidateId);assert.deepEqual(r.timeline,[1200,1300]);assert.equal(r.cursor,cursor);assert.equal(h.cursor,String(cursor));assert.equal(h.undo,String(cursor));assert.equal(h.redo,String(1-cursor));assert.equal(await p.$eval('#undo',x=>x.disabled),cursor===0);assert.equal(await p.$eval('#redo',x=>x.disabled),cursor===1);assert.equal(await state(p),'saved');return{r,h}}
const capture=async(p,name)=>{const native=await doc(p),r=await receipt(p);writeFileSync(join(out,name+'.document.json'),native);writeFileSync(join(out,name+'.receipt.json'),JSON.stringify(r,null,2)+'\n');return {native,r}}
let browser
try{
 const defaults=await puppeteer.defaultArgs({headless:true});browser=await puppeteer.launch({headless:true,ignoreDefaultArgs:['--disable-back-forward-cache'],args:['--no-sandbox','--disable-setuid-sandbox','--enable-features=BackForwardCache']})
 const chrome=await browser.version();log('products',{chrome,sourceCommit,products,defaultDisablesBFCache:defaults.some(a=>a==='--disable-back-forward-cache'),actualFeatureArgs:browser.process().spawnargs.filter(a=>/features|back-forward-cache/.test(a))})
 const ctx=await browser.createBrowserContext(),a=await open(ctx),initial=await capture(a,'initial')
 // Independently observe all displayed evidence vanish while a real new engine review is pending.
 await a.evaluate(()=>{window.withdrawals=[];const ids=['receipt','before-plan','current-plan','dimensions','changes','holds','diagnostics'];new MutationObserver(()=>{const pending=document.querySelector('#analysis-status').dataset.state==='pending';if(pending)window.withdrawals.push(Object.fromEntries(ids.map(id=>[id,document.getElementById(id).childNodes.length])))}).observe(document.querySelector('main'),{subtree:true,childList:true,attributes:true,attributeFilter:['data-state']})})
 const moved=await move(a,1300),current=await capture(a,'moved');assert.notEqual(moved.current.groundHash,initial.r.current.groundHash);assert.equal(moved.current.firstHash,initial.r.current.firstHash);assert.equal(moved.changes.length,7)
 const withdrawal=await a.evaluate(()=>window.withdrawals);assert.ok(withdrawal.some(w=>Object.values(w).every(v=>v===0)));assert.ok(moved.holds.some(h=>h.domain==='study-fitted'&&h.state==='withheld'));assert.ok(moved.holds.some(h=>h.domain==='cloak-installation-evidence'&&h.state==='withheld'));log('all-evidence-withdrawal',{withdrawal,holds:moved.holds.filter(h=>h.state==='withheld').map(h=>h.domain)})
 const cursor1raw=await save(a);let stored=JSON.parse(cursor1raw),portable=JSON.parse(stored.draft);assert.equal(portable.cursor,1);assert.equal(portable.document,current.native);writeFileSync(join(out,'cursor1.checkpoint.json'),cursor1raw)
 await a.reload();await a.waitForSelector('#checkpoint[data-state="restore-required"]');assert.equal(await a.$eval('#save',x=>x.disabled),true);await restore(a,1300);let c1=await checkPersist(a,1300,1,current.native,cursor1raw,moved.candidateId);assert.notEqual(c1.r.base.sessionId,moved.base.sessionId);await capture(a,'restored-cursor1');log('cursor1-reload',{checkpointHash:hash(cursor1raw),nativeHash:c1.r.documentHash,history:c1.h})
 await action(a,'undo',1200);assert.equal(await doc(a),initial.native);const cursor0raw=await save(a);stored=JSON.parse(cursor0raw);portable=JSON.parse(stored.draft);assert.equal(portable.cursor,0);assert.deepEqual(portable.timeline,[1200,1300]);assert.equal(portable.document,initial.native);writeFileSync(join(out,'cursor0.checkpoint.json'),cursor0raw)
 await a.reload();await a.waitForSelector('#checkpoint[data-state="restore-required"]');await restore(a,1200);let c0=await checkPersist(a,1200,0,initial.native,cursor0raw,moved.candidateId);assert.notEqual(c0.r.base.sessionId,c1.r.base.sessionId);await capture(a,'restored-cursor0');log('cursor0-reload',{checkpointHash:hash(cursor0raw),nativeHash:c0.r.documentHash,history:c0.h})
 await action(a,'redo',1300);assert.equal(await doc(a),current.native);const kept=await save(a);assert.notEqual(kept,cursor1raw);assert.equal(JSON.parse(kept).draft,JSON.parse(cursor1raw).draft)
 if(stalePortable){const native=await doc(a),before=await raw(a);const [chooser]=await Promise.all([a.waitForFileChooser(),a.click('#import')]);await chooser.accept([stalePortable]);await a.waitForFunction(()=>/stale|different accepted source/.test(document.querySelector('#error').textContent));assert.equal(await doc(a),native);assert.equal(await raw(a),before);log('prior-product-portable-refused',{error:await txt(a,'error'),inputHash:hash(readFileSync(stalePortable))})}
 const b=await open(ctx,1300,true);assert.equal(await doc(b),current.native);assert.equal(await raw(b),kept)
 // Real Web Lock. A queues an reviewed local revision, then makes a newer edit
 // while waiting. B also queues a newer valid revision. The stale A request
 // must not write old bytes and the B writer must win exactly.
 await b.evaluate(k=>{void navigator.locks.request(k,()=>new Promise(resolve=>{window.releaseHeld=resolve}))},key);await b.waitForFunction(()=>Boolean(window.releaseHeld))
 const pending=(p,n)=>p.waitForFunction(async(k,n)=>(await navigator.locks.query()).pending.filter(x=>x.name===k).length===n,{polling:25},key,n)
 await move(a,1350);const obsoleteNative=await doc(a);await a.bringToFront();await a.click('#save');await pending(a,1);assert.equal(await raw(a),kept)
 await move(a,1250);const latestA=await doc(a);assert.notEqual(latestA,obsoleteNative);assert.equal(await raw(a),kept)
 await move(b,1400);const winnerNative=await doc(b);await b.bringToFront();await b.click('#save');await pending(b,2)
 assert.equal(await raw(a),kept);await b.evaluate(()=>window.releaseHeld());await b.waitForFunction(async k=>{const q=await navigator.locks.query();return ![...q.held,...q.pending].some(x=>x.name===k)},{polling:25},key)
 await b.waitForSelector('#checkpoint[data-state="saved"]');await a.waitForSelector('#checkpoint[data-state="conflict"]');const winningRaw=await raw(b);assert.equal(await raw(a),winningRaw);assert.notEqual(winningRaw,kept);assert.equal(JSON.parse(JSON.parse(winningRaw).draft).document,winnerNative);assert.equal(await doc(a),latestA);assert.equal((await receipt(a)).documentHash,hash(latestA));assert.equal(await a.$eval('#save',x=>x.disabled),true);writeFileSync(join(out,'lock-winner.checkpoint.json'),winningRaw);log('superseded-queued-save-and-cross-tab-CAS',{beforeHash:hash(kept),obsoleteDocumentHash:hash(obsoleteNative),latestLocalDocumentHash:hash(latestA),winnerDocumentHash:hash(winnerNative),winnerCheckpointHash:hash(winningRaw),loserState:await state(a),loserError:await txt(a,'error')})
 await restore(a,1400);assert.equal(await doc(a),winnerNative);assert.equal(await raw(a),winningRaw)
 // Actual navigation, not synthetic events. While A is away B saves a fresh
 // checkpoint. If BFCache is supported, A must detect conflict on a genuine
 // persisted pageshow. Otherwise prove actual reload recovery and disclose.
 await move(a,1450);const dirty=await doc(a),beforeNav=await a.evaluate(()=>({id:navIdentity,events:lifecycle}));assert.equal(await raw(a),winningRaw)
 await a.goto(origin+'/away');await move(b,1350);const navWinnerDoc=await doc(b),navWinnerRaw=await save(b);assert.notEqual(navWinnerRaw,winningRaw)
 await a.bringToFront();await a.goBack();await a.waitForFunction(()=>window.lifecycle?.some(e=>e.type==='pageshow'));const afterNav=await a.evaluate(()=>({id:navIdentity,events:lifecycle,navType:performance.getEntriesByType('navigation')[0]?.type,notRestoredReasons:performance.getEntriesByType('navigation')[0]?.notRestoredReasons?.toJSON?.()||null}))
 const persisted=afterNav.events.some(e=>e.type==='pageshow'&&e.persisted&&e.isTrusted)
 if(persisted){assert.equal(afterNav.id,beforeNav.id);await complete(a,1450);assert.equal(await doc(a),dirty);await a.waitForSelector('#checkpoint[data-state="conflict"]');assert.equal(await a.$eval('#save',el=>el.disabled),true)}
 else{assert.notEqual(afterNav.id,beforeNav.id);await a.waitForSelector('#checkpoint[data-state="restore-required"]');await complete(a,1200);assert.notEqual(await doc(a),dirty);assert.equal(await a.$eval('#save',el=>el.disabled),true)}
 assert.equal(await raw(a),navWinnerRaw);const checkpointState=await state(a);await restore(a,1350);assert.equal(await doc(a),navWinnerDoc);assert.equal(await raw(a),navWinnerRaw);log('actual-history-navigation-recovery',{persisted,beforeNav,afterNav,checkpointState,notUsed,restoredDocumentHash:hash(navWinnerDoc),keptCheckpointHash:hash(navWinnerRaw)})
 assert.deepEqual(errors,[]);const proof={chrome,sourceCommit,products,sourceRevision:moved.sourceRevision,sourcePins:moved.sourcePins,bfcacheObserved:persisted,notUsed,logs};writeFileSync(join(out,'focused-proof.json'),JSON.stringify(proof,null,2)+'\n');console.log('proof SHA256',hash(readFileSync(join(out,'focused-proof.json'))))
}finally{await browser?.close();server.close()}
