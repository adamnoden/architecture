import assert from 'node:assert/strict'
import {createHash,createPublicKey,verify} from 'node:crypto'
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createRequire} from 'node:module'
import {setTimeout as sleep} from 'node:timers/promises'
const [sourceInput,buildInput,bathInput,evidenceInput]=process.argv.slice(2)
const source=resolve(sourceInput),build=resolve(buildInput),bathRoot=resolve(bathInput),out=resolve(evidenceInput),puppeteer=createRequire(join(source,'package.json'))('puppeteer')
mkdirSync(out,{recursive:true})
const put=(name,value)=>writeFileSync(join(out,name),typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value,null,2)+'\n')
const hash=b=>createHash('sha256').update(b).digest('hex')
const walk=root=>new Map(readdirSync(root,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(f=>{const p=join(f.parentPath,f.name);return [p.slice(root.length),readFileSync(p)]}))
const pins=map=>Object.fromEntries([...map].map(([k,v])=>[k,hash(v)]))
const bathFiles=walk(bathRoot),bathPins=pins(bathFiles),expectedBath={
 '/door.html':'cc0e340b8e82e3595d0ee1be046a2f82cbfe8af21c4817eb5bcb3b26278e2c47',
 '/assets/ade-door/door-Dhik-WQg.css':'58690d9b5fb89ce0d7ad92486002f2d0ec9757a0957a7c2734329addac4f3534',
 '/assets/ade-door/door-SxOWVSBW.js':'95179273fc41e1307ccf4a275cefb7c8c832d396ea848a11e02cea655053d4c1',
 '/assets/ade-door/plan-worker-CDJayAmM.js':'6029576d78f3d916cddac8f274c4feb5780649ebae27204d6145a184cf92704c'}
assert.deepEqual(bathPins,expectedBath)
const products=pins(walk(build));assert.equal(Object.keys(products).length,3);assert.ok(products['/projected-draft.html'])
const requests=[],errors=[],checks=[],captures={};const log=(label,result={})=>{checks.push({label,...result});console.log(label,JSON.stringify(result));put('progress.json',{products,bathPins,checks,captures})}
const bathServer=createServer((req,res)=>{const f=bathFiles.get((req.url||'').replace(/^\/architecture/,''));if(!f)return res.writeHead(404).end();const type=req.url.endsWith('.html')?'text/html':req.url.endsWith('.css')?'text/css':'text/javascript';res.writeHead(200,{'Cache-Control':'no-store','Content-Type':type}).end(f)})
await new Promise(r=>bathServer.listen(0,'127.0.0.1',r))
const bridge=spawn(process.execPath,['--import','tsx','project/ade/private-study/projected-plant-bridge.ts',build,'0'],{cwd:source,stdio:['ignore','pipe','pipe']})
let bridgeLog='',bridgeErr='';bridge.stderr.on('data',b=>{bridgeErr+=b;put('bridge.stderr.log',bridgeErr)})
const boot=await new Promise((ok,reject)=>{bridge.stdout.on('data',b=>{bridgeLog+=b;put('bridge.stdout.log',bridgeLog);for(const line of bridgeLog.split('\n')){try{const j=JSON.parse(line);if(j.origin)ok(j)}catch{}}});bridge.on('error',reject);bridge.on('exit',n=>reject(Error('Bridge exit '+n+' '+bridgeErr)))})
put('bridge-bootstrap.json',boot);const origin=boot.origin;assert.deepEqual(boot.assets,products)
const bathOrigin='http://127.0.0.1:'+bathServer.address().port,url=origin+'/projected-draft.html',key='ovid-projected-mixed-nominal-draft/1',bathKey='ovid-family-bath-door-session/1'
const sentinels={ [bathKey]:'immutable-bath-sentinel','ovid-room-use-draft/1':'immutable-room-use-sentinel','ovid-joined-wall-draft/1':'immutable-joined-sentinel','ovid-mixed-nominal-draft/1':'immutable-mixed-sentinel'}
const txt=(p,id)=>p.$eval('#'+id,n=>n.textContent??''),data=(p,id)=>p.$eval('#'+id,n=>n.dataset.state||''),raw=(p,k=key)=>p.evaluate(k=>localStorage.getItem(k),k),doc=p=>txt(p,'native-document'),receipt=async p=>JSON.parse(await txt(p,'receipt'))
const geometry=n=>{const d=JSON.parse(n).design,g=d.storeys.GROUND,o=g.openings.find(v=>v.id==='GROUND/plant-replacement'),w=g.partitions.find(v=>v.id==='GROUND/cloak-south');return{width:o.widthMm,coordinate:w.from[1],candidateId:d.source.id,design:d}}
const complete=async(p,width,coordinate)=>{await p.waitForFunction((width,coordinate)=>{if(document.querySelector('#analysis-status')?.dataset.state!=='complete')return false;try{const g=JSON.parse(document.querySelector('#native-document').textContent).design.storeys.GROUND;return g.openings.find(v=>v.id==='GROUND/plant-replacement').widthMm===width&&g.partitions.find(v=>v.id==='GROUND/cloak-south').from[1]===coordinate}catch{return false}},{polling:50,timeout:90000},width,coordinate);const r=await receipt(p);assert.equal(r.documentHash,hash(await doc(p)));return r}
const noProjection=async p=>{assert.equal(await txt(p,'plant-receipt'),'');assert.equal(await txt(p,'plant-result'),'');assert.notEqual(await data(p,'plant-status'),'complete')}
const edit=async(p,input,button,value,width,coordinate)=>{await p.bringToFront();await p.click('#'+input,{clickCount:3});await p.keyboard.down('Control');await p.keyboard.press('a');await p.keyboard.up('Control');await p.type('#'+input,String(value));await p.click('#'+button);await noProjection(p);return complete(p,width,coordinate)}
const undoRedo=async(p,id,width,coordinate)=>{await p.bringToFront();await p.waitForSelector('#'+id+':enabled');await p.click('#'+id);await noProjection(p);return complete(p,width,coordinate)}
const captureNominal=async(p,name)=>{const native=await doc(p),r=await receipt(p),nominal=await txt(p,'receipt');put(name+'.document.json',native);put(name+'.nominal-receipt.json',nominal);let domSvgHashes={};for(const id of ['before-plan','current-plan']){const svg=await p.$eval('#'+id,n=>n.querySelector('svg')?.outerHTML||'');assert.match(svg,/^<svg[\s>]/);put(name+'.'+id+'.dom.svg',svg);domSvgHashes[id]=hash(svg)}captures[name]={documentHash:hash(native),nominalReceiptHash:hash(nominal),domSvgHashes,plantEvidence:await txt(p,'plant-evidence')};return{native,r}}
const projectionTransport=async p=>{await p.evaluateOnNewDocument(()=>{
 const orig=window.fetch.bind(window),t=window.projectionTransport={mode:'pass',requests:[],keys:[],released:[]};
 window.releaseProjection=i=>{const row=t.requests[i];if(!row?.release)throw Error('No held genuine transport '+i);row.release();t.released.push(i)}
 window.fetch=async(input,init)=>{
   const path=new URL(typeof input==='string'?input:input.url,location.href).pathname;
   if(path==='/private/projected-plant/key'){const r=await orig(input,init);t.keys.push(await r.clone().text());return r}
   if(path!=='/private/projected-plant'||init?.method!=='POST')return orig(input,init);
   const mode=t.mode;t.mode='pass';const row={mode,request:init.body};t.requests.push(row);
   // Test-only hold ignores cancellation at transport, never changes the UI's AbortSignal.
   const opts=mode==='hold'?{...init,signal:undefined}:init;
   try{
      const r=await orig(input,opts);row.status=r.status;row.response=await r.clone().text();
      if(mode==='hold'){await new Promise(resolve=>{row.release=resolve;row.held=true});row.delivered=true;return r}
      if(mode==='tamper'){
        const wire=JSON.parse(row.response);wire.reply.projection.candidateId='SPECIMEN-FORGED-UNAUTHORIZED-PROJECTION';
        const {schema,request,projection,case:authoredCase,result}=wire.reply;
        const bytes=new TextEncoder().encode(JSON.stringify({schema,request,projection,case:authoredCase,result}));
        wire.reply.replyHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
        row.tampered=JSON.stringify(wire);row.delivered=true;return new Response(row.tampered,{status:r.status,headers:r.headers});
      }
      row.delivered=true;return r
   }catch(e){row.failure=String(e);throw e}
 };
 })};
const track=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push({method:r.method(),url:r.url()}))};
const open=async ctx=>{const p=await ctx.newPage();track(p);await p.setViewport({width:1440,height:1000});p.setDefaultTimeout(90000);await projectionTransport(p);await p.goto(url);await complete(p,1400,1200);return p}
const transportCount=p=>p.evaluate(()=>window.projectionTransport.requests.length)
const waitTransport=async(p,index,held=false)=>{await p.waitForFunction((i,held)=>{const v=window.projectionTransport.requests[i];return v&&(v.failure||v.response&&(held?v.held:v.delivered))},{timeout:300000,polling:50},index,held);const row=await p.evaluate(i=>{const {release,...rest}=window.projectionTransport.requests[i];return rest},index);assert.equal(row.status,200,row.response||row.failure);return row}
const validateActualEnvelope=(row,jwk)=>{const wire=JSON.parse(row.response);assert.equal(Object.keys(wire).length,2);assert.equal(JSON.stringify(wire.reply.request),row.request);assert.ok(verify('sha256',Buffer.from(JSON.stringify(wire.reply)),{key:createPublicKey({key:jwk,format:'jwk'}),dsaEncoding:'ieee-p1363'},Buffer.from(wire.signature,'base64url')));const {schema,request,projection,case:authoredCase,result}=wire.reply;assert.equal(wire.reply.replyHash,hash(JSON.stringify({schema,request,projection,case:authoredCase,result})));assert.equal(JSON.stringify(authoredCase.draft),projection.document);return wire.reply}
let jwk
const getKey=async p=>{const keys=await p.evaluate(()=>window.projectionTransport.keys);assert.ok(keys.length);const received=JSON.parse(keys[0]);if(jwk)assert.deepEqual(received,jwk);else{jwk=received;put('bridge-public-key.json',keys[0])}return jwk}
const captureNative=async(p,name,index,width,coordinate)=>{
 const row=await waitTransport(p,index);const key=await getKey(p),reply=validateActualEnvelope(row,key);
 put(name+'.request.json',row.request);put(name+'.native-envelope.json',row.response);put(name+'.projection-document.json',reply.projection.document)
 await p.waitForFunction(()=>document.querySelector('#plant-status')?.dataset.state==='complete'&&!!document.querySelector('#plant-receipt')?.textContent,{timeout:90000,polling:50});const dom=await txt(p,'plant-receipt');put(name+'.plant-receipt.json',dom);assert.deepEqual(JSON.parse(dom),reply);const nominal=await captureNominal(p,name);
 assert.equal(reply.request.document,nominal.native);assert.equal(reply.request.base.sessionId,nominal.r.base.sessionId);assert.equal(reply.request.base.revision,nominal.r.base.revision);assert.equal(reply.request.sourceRevision,nominal.r.sourceRevision);assert.equal(reply.projection.widthMm,width);assert.equal(geometry(reply.request.document).coordinate,coordinate);
 const project=geometry(reply.projection.document),mixed=geometry(nominal.native);
 assert.equal(project.width,width);assert.equal(project.coordinate,1200);assert.notEqual(project.candidateId,mixed.candidateId);assert.deepEqual(project.design.storeys.FIRST,mixed.design.storeys.FIRST);
 const result=reply.result;assert.equal(result.physicalAcceptance,false);assert.equal(result.siteAcceptance,false);assert.equal(result.fittedClearance,null);
 if(width===1200){assert.deepEqual(result.rawY,[4000,5200]);assert.deepEqual(result.sleeveMargins,[270,270]);assert.equal(result.cargoSurplus,200);assert.equal(result.siblingMargin,30);assert.deepEqual(result.centreMargins,[325,325]);assert.equal(result.status,'RAW_GEOMETRY_ONLY');assert.deepEqual(result.projection.map(v=>v.y),[4335,4495,4705,4865])}
 else if(width===600){assert.deepEqual(result.rawY,[4300,4900]);assert.deepEqual(result.sleeveMargins,[-30,-30]);assert.equal(result.cargoSurplus,-400);assert.equal(result.status,'WITHHELD');assert.equal(result.projection,null)}
 else throw Error('Unexpected width');
 const evidence=await txt(p,'plant-evidence'),visible=await txt(p,'plant-result'),status=await txt(p,'plant-status');assert.match(evidence+' '+visible+' '+status,/isolat|separat|Plant.only/i);if(coordinate!==1200)assert.match(evidence,/Only the Plant door width may change|mixed.*refus/i);
 assert.match(visible,new RegExp(result.status,'i'));assert.match(visible,new RegExp(String(result.cargoSurplus).replace('-','[-−]')));assert.equal(nominal.r.plantEvidence.computed,false);assert.equal(nominal.r.plantEvidence.projection,null)
 put(name+'.visible.json',{evidence,visible,status,state:await data(p,'plant-status')});
 await p.screenshot({path:join(out,name+'.png'),fullPage:true});captures[name]={...captures[name],nativeEnvelopeHash:hash(row.response),plantReceiptHash:hash(dom),projectedDocumentHash:hash(reply.projection.document),requestHash:hash(row.request),caseDigest:result.caseDigest,draftDigest:result.draftDigest,status:result.status,signatureVerified:true,visible};
 log(name,{width,coordinate,projectionCandidate:project.candidateId,mixedCandidate:mixed.candidateId,requestId:reply.request.requestId,base:reply.request.base.revision,caseDigest:result.caseDigest,status:result.status,rawY:result.rawY,sleeveMargins:result.sleeveMargins,cargoSurplus:result.cargoSurplus});
 return {reply,nominal,dom,row}
}
const review=async(p,name,width,coordinate)=>{const i=await transportCount(p);await p.bringToFront();await p.waitForSelector('#review-plant:enabled');await p.click('#review-plant');return captureNative(p,name,i,width,coordinate)}
const save=async p=>{const old=await raw(p);await p.bringToFront();await p.waitForSelector('#save:enabled');await p.click('#save');await p.waitForFunction((k,o)=>localStorage.getItem(k)&&localStorage.getItem(k)!==o,{polling:50},key,old);await p.waitForSelector('#checkpoint[data-state="saved"]');return raw(p)}
const stableFirst=(r,initial)=>{assert.equal(r.current.firstHash,initial.r.current.firstHash);assert.equal(r.current.firstSvgHash,initial.r.current.firstSvgHash)}
let browser
try{
 const response=await fetch(origin+'/private/projected-plant/key');assert.equal(response.status,200);const bridgeKeyRaw=await response.text();put('bridge-bootstrap-http-key.json',bridgeKeyRaw)
 for(const [path,digest] of Object.entries(products)){const r=await fetch(origin+path);assert.equal(r.status,200);assert.equal(hash(Buffer.from(await r.arrayBuffer())),digest)}
 browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-setuid-sandbox']});log('exact-runtime',{chrome:await browser.version(),products,bathPins,origin,bathOrigin,sourceRevision:boot.sourceRevision})
 const ctx=await browser.createBrowserContext(),bath=await ctx.newPage();track(bath);await bath.goto(bathOrigin+'/architecture/door.html');await bath.waitForFunction(()=>document.querySelector('#saved-position')?.textContent==='Kept position: 5900 mm from south datum'&&document.querySelector('#plan svg'));await bath.click('#edit-position');await bath.click('#try-plausible');await bath.click('#review');await bath.waitForSelector('#commit:enabled');await bath.click('#commit');await bath.waitForFunction(()=>document.querySelector('#saved-position')?.textContent==='Kept position: 5700 mm from south datum');const bathKept=await raw(bath,bathKey),bathPlan=await bath.$eval('#plan svg',n=>n.outerHTML);assert.ok(bathKept);put('bath-control.checkpoint.json',bathKept);put('bath-control.dom.svg',bathPlan);log('bath-baseline',{keptHash:hash(bathKept),planHash:hash(bathPlan)})
 const a=await open(ctx);assert.equal(await raw(a),null);await a.evaluate(s=>Object.entries(s).forEach(([k,v])=>localStorage.setItem(k,v)),sentinels);await noProjection(a);
 const initial=await captureNominal(a,'initial');await a.screenshot({path:join(out,'initial.png'),fullPage:true});assert.equal(geometry(initial.native).width,1400)
 const pR=await edit(a,'plant-width','apply-plant',1200,1200,1200);stableFirst(pR,initial);assert.equal(pR.changes.length,1);
 const plantOnly=await captureNominal(a,'plant-only');
 // Genuine old signed response at Plant-only cursor one; change mixed document at same width.
 await a.evaluate(()=>window.projectionTransport.mode='hold');const delayedIndex=await transportCount(a);await a.click('#review-plant');
 const delayed=await waitTransport(a,delayedIndex,true);const delayedReply=validateActualEnvelope(delayed,await getKey(a));
 assert.deepEqual(JSON.parse(bridgeKeyRaw),jwk);put('delayed-old.request.json',delayed.request);put('delayed-old.native-envelope.json',delayed.response);assert.equal(delayedReply.request.document,plantOnly.native);await noProjection(a);
 const mR=await edit(a,'coordinate','apply-wall',1300,1200,1300);stableFirst(mR,initial);assert.equal(mR.changes.length,7);assert.match(await txt(a,'dimensions'),/10\.83/);assert.match(await txt(a,'dimensions'),/1\.89/);assert.match(await txt(a,'dimensions'),/4000[–\- ,]+5200/);
 const mixed1200=await review(a,'mixed1200',1200,1300);assert.equal(mixed1200.reply.projection.document,delayedReply.projection.document);assert.notEqual(mixed1200.reply.request.document,delayedReply.request.document);
 await a.evaluate(i=>window.releaseProjection(i),delayedIndex);await sleep(500);assert.equal(await txt(a,'plant-receipt'),mixed1200.dom);assert.equal(await txt(a,'error'),'');log('superseded-genuine-same-projection',{oldReplyHash:delayedReply.replyHash,currentReplyHash:mixed1200.reply.replyHash,projectionBytesEqual:true,mixedBytesDifferent:true,oldDeliveryObserved:await a.evaluate(i=>window.projectionTransport.requests[i].delivered,delayedIndex)})
 const beforeBad=await doc(a);await a.click('#plant-width',{clickCount:3});await a.keyboard.down('Control');await a.keyboard.press('a');await a.keyboard.up('Control');await a.type('#plant-width','not-a-number');await a.click('#apply-plant');await a.waitForFunction(()=>document.querySelector('#error')?.textContent);assert.equal(await doc(a),beforeBad);await noProjection(a);log('malformed-edit-refused',{error:await txt(a,'error'),oldProjectionWithdrawn:true})
 const wR=await edit(a,'plant-width','apply-plant',600,600,1300);stableFirst(wR,initial);const mixed600=await review(a,'mixed600',600,1300);assert.notEqual(mixed600.reply.replyHash,mixed1200.reply.replyHash);assert.notEqual(mixed600.nominal.r.current.groundHash,mixed1200.nominal.r.current.groundHash)
 const kept=await save(a),portable=JSON.parse(kept).draft;await noProjection(a);assert.equal(JSON.parse(portable).document,mixed600.nominal.native);assert.equal(JSON.parse(portable).cursor,3);assert.equal(JSON.parse(portable).timeline.length,3);assert.ok(!kept.includes('RAW_GEOMETRY_ONLY')&&!kept.includes('ccr-plant-pavilion-case/1')&&!kept.includes('replyHash'));put('saved.checkpoint.json',kept);put('portable.json',portable)
 const downloads=join(out,'downloads');mkdirSync(downloads,{recursive:true});await (await a.createCDPSession()).send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});await a.click('#export');let download;for(let i=0;i<200&&!download;i++){download=readdirSync(downloads).find(f=>f.endsWith('.json'));if(!download)await sleep(50)}assert.ok(download);assert.equal(readFileSync(join(downloads,download),'utf8'),portable);log('save-and-export',{keptHash:hash(kept),portableHash:hash(portable),noPersistedReceipt:true})
 await a.reload();await a.waitForSelector('#checkpoint[data-state="restore-required"]');await noProjection(a);await a.click('#restore');await complete(a,600,1300);await noProjection(a);assert.equal(await doc(a),mixed600.nominal.native);assert.equal(await raw(a),kept);const restored=await captureNominal(a,'restored600');assert.notEqual(restored.r.base.sessionId,mixed600.nominal.r.base.sessionId);assert.deepEqual(restored.r.timeline,mixed600.nominal.r.timeline);log('reload-cold-history',{restoredSession:restored.r.base.sessionId,previousSession:mixed600.nominal.r.base.sessionId,cursor:restored.r.cursor,noProjectionRestored:true})
 const undoR=await undoRedo(a,'undo',1200,1300);assert.equal(await doc(a),mixed1200.nominal.native);stableFirst(undoR,initial);assert.equal(undoR.cursor,2);assert.equal(undoR.timeline.length,3)
 const undo=await review(a,'undo1200',1200,1300);assert.equal(undo.reply.projection.document,mixed1200.reply.projection.document);assert.notEqual(undo.reply.request.base.sessionId,mixed1200.reply.request.base.sessionId);assert.notEqual(undo.reply.request.portable,mixed1200.reply.request.portable)
 const redoR=await undoRedo(a,'redo',600,1300);assert.equal(await doc(a),mixed600.nominal.native);stableFirst(redoR,initial);assert.equal(redoR.cursor,3)
 await a.evaluate(()=>window.projectionTransport.mode='tamper');const badIndex=await transportCount(a);await a.click('#review-plant');const bad=await waitTransport(a,badIndex);const orig=validateActualEnvelope(bad,await getKey(a));assert.equal(orig.result.status,'WITHHELD');assert.ok(bad.tampered);const tampered=JSON.parse(bad.tampered);assert.equal(tampered.signature,JSON.parse(bad.response).signature);assert.notEqual(tampered.reply.replyHash,orig.replyHash);
 assert.equal(verify('sha256',Buffer.from(JSON.stringify(tampered.reply)),{key:createPublicKey({key:jwk,format:'jwk'}),dsaEncoding:'ieee-p1363'},Buffer.from(tampered.signature,'base64url')),false)
 await a.waitForFunction(()=>/signature.*refus/i.test(document.querySelector('#plant-status')?.textContent+' '+document.querySelector('#error')?.textContent),{timeout:90000,polling:50});await noProjection(a);assert.equal(await doc(a),mixed600.nominal.native);assert.equal(await raw(a),kept);put('tampered.request.json',bad.request);put('tampered.genuine-native-envelope.json',bad.response);put('tampered.rehashed-envelope.json',bad.tampered);put('tampered.refusal.json',{status:await txt(a,'plant-status'),error:await txt(a,'error')});log('invalid-projection-refused',{state:await data(a,'plant-status'),status:await txt(a,'plant-status'),error:await txt(a,'error')})
 const redo=await review(a,'redo600',600,1300);assert.equal(redo.reply.projection.document,mixed600.reply.projection.document);assert.equal(redo.reply.request.document,mixed600.reply.request.document);assert.equal(await raw(a),kept);log('recovery-native600',{signatureVerified:true})
 const malformed={...redo.reply.request,document:initial.native};const rejected=await a.evaluate(async input=>{const response=await fetch('/private/projected-plant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});return{status:response.status,body:await response.text()}},malformed);
 assert.equal(rejected.status,422);assert.match(rejected.body,/exact mixed history and cursor|projection request/);put('malformed-native-request.json',malformed);put('malformed-native-refusal.json',rejected);assert.equal(await txt(a,'plant-receipt'),redo.dom);log('native-mixed-request-refused',rejected)
 const ctx2=await browser.createBrowserContext(),c=await open(ctx2);assert.equal(await raw(c),null);await c.bringToFront();const [chooser]=await Promise.all([c.waitForFileChooser(),c.click('#import')]);await chooser.accept([join(out,'portable.json')]);await complete(c,600,1300);await noProjection(c);assert.equal(await doc(c),mixed600.nominal.native);assert.equal(await raw(c),null);assert.equal(await raw(a),kept);await captureNominal(c,'imported600');log('portable-import-isolated',{identicalDocument:true,noProjectionImported:true})
 for(const [k,v] of Object.entries(sentinels))assert.equal(await raw(a,k),v)
 await bath.reload();await bath.waitForFunction(()=>document.querySelector('#saved-position')?.textContent==='Kept position: 5700 mm from south datum'&&document.querySelector('#plan svg'));assert.equal(await raw(bath,bathKey),bathKept);assert.equal(await bath.$eval('#plan svg',n=>n.outerHTML),bathPlan);assert.deepEqual(pins(walk(bathRoot)),expectedBath);log('bath-and-old-private-keys-retained',{keptHash:hash(bathKept),planHash:hash(bathPlan),sentinels})
 await a.bringToFront();await a.setViewport({width:390,height:844});await a.screenshot({path:join(out,'redo600-narrow.png'),fullPage:true});const narrow=await a.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));assert.equal(narrow.width,narrow.scrollWidth);log('narrow-layout',narrow);
 assert.deepEqual(errors,[]);put('browser-network.json',requests);put('manifest.json',{products,bathPins,checks,captures,narrow,browserErrors:errors,realBFCache:'not exercised (prior runtime hold)'});
 console.log('PASS independent Chrome projected Plant replay')
}catch(e){put('failure.json',{message:String(e),stack:e.stack,checks,captures,errors,requests});throw e}
finally{if(browser)await browser.close();bridge.kill();await new Promise(r=>bathServer.close(r))}
