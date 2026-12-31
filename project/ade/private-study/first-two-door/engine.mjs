import {execFileSync} from 'node:child_process';
import {prepareCurrentDesignCompile} from './compiler/reference-house/current-design/compile.ts';
import {admitDesignSnapshot} from './compiler/reference-house/current-design/snapshot.ts';
import {renderDrawingSceneV2Svg} from './compiler/publication-drawing-v2/svg.ts';
import {sha256SemanticFingerprint as sha, stableJsonStringify} from './compiler/core/identity.ts';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import assert from 'node:assert/strict';
import {request} from './request.mjs'
import fs from 'node:fs'
import http from 'node:http'
import {stripTypeScriptTypes} from 'node:module'
import {spawn} from 'node:child_process'
export async function start(boundary) {
const root=process.cwd(), zip=root+'/study.zip';
assert.ok(zip,'Set RC_ARCHIVE_PATH to a local copy of the reviewed source archive');
assert.equal(execFileSync('git',['hash-object','--',zip],{encoding:'utf8'}).trim(),'6051e12e4379bcd58ce6f160af8ee7048d67070c');
const home=root, hash=x=>createHash('sha256').update(x).digest('hex')
assert.equal(hash(fs.readFileSync(zip)),'d8ac19399057b59ef99553d905861a5115ff706b551239b5e13bedda65ec47e4')
const read=p=>execFileSync('unzip',['-p',zip,p],{encoding:'utf8',maxBuffer:4*1024*1024});
const s=JSON.parse(read('receipts/source-snapshot.json')).snapshot;
assert.equal(hash(read('receipts/source-snapshot.json')),'2f36805faa35f00629cb09c3c5c709e71b185e0b45def15b910bc411b2b0b6e3')
assert.equal(sha(s),'5f3032c6fd0a370a2ddaaf6e97bff3fe7798520c41a62210c0c4822e4f31d8f8')
let lay=read('source/development-layout.ts').replace('../../../../compiler/reference-house/current-design/snapshot.js',pathToFileURL(root+'/compiler/reference-house/current-design/snapshot.ts').href).replace('../north-corridor/source.js',pathToFileURL(root+'/project/had/studies/north-corridor/source.ts').href);
const trans=ts.transpileModule(lay,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {developmentWalls}=await import('data:text/javascript;base64,'+Buffer.from(trans).toString('base64'));
const host='FIRST/north-corridor-wall',cap='FIRST/north-corridor-east-cap',opening='FIRST/principal-door'
const need=(ok,message)=>{if(!ok)throw Error(message)}
function one(items,id){
 const hits=items.filter(o=>o.id===id)
 need(hits.length===1,'Missing or ambiguous object')
 return hits[0]
}
const door=x=>one(x.storeys.FIRST.openings,opening),original=door(s)
function guard(x){
 const copy=structuredClone(x),d=door(copy),b=one(copy.storeys.FIRST.openings,'FIRST/bed4-door')
 assert.ok([975,1050].includes(d.widthMm)&&d.centreMm>=8537&&d.centreMm<=8636)
 assert.ok(Number.isSafeInteger(b.centreMm)&&b.centreMm>=3350&&b.centreMm<=4150)
 b.centreMm=3750
 for(const k of ['widthMm','centreMm']){
  need(Number.isSafeInteger(d[k])&&d[k]>0,'Use positive whole millimetres')
  d[k]=original[k]
 }
 need(stableJsonStringify(copy)===stableJsonStringify(s),'Outside the two-door edit scope')
 assert.deepEqual(copy,s)
}
function draft(widthMm,centreMm,bed){
 const x=structuredClone(s);Object.assign(door(x),{widthMm,centreMm});one(x.storeys.FIRST.openings,'FIRST/bed4-door').centreMm=bed;return x
}
function inspect(x){
 guard(x)
 const a=admitDesignSnapshot(x)
 guard(a);assert.deepEqual(door(a),door(x))
 const d=door(a),f=a.storeys.FIRST
 one(f.partitions,host);one(f.partitions,cap)
 const walls=developmentWalls(a),h=one(walls,host),c=one(walls,cap)
 need(d.kind==='door'&&d.hostWallId===host&&h.axis==='x'&&c.axis==='y'&&!c.holes.length&&
 h.hi===(c.band[0]+c.band[1])/2&&c.hi===(h.band[0]+h.band[1])/2&&c.lo<h.band[0],'Join not established')
 const {widthMm:w,centreMm:x0}=d,lo=x0-w/2,hi=x0+w/2,west=c.band[0]
 need(lo>=h.lo&&hi<=h.hi,'Opening extends beyond its host')
 const hits=h.holes.filter(([l,r])=>l<=hi&&lo<=r)
 need(hits.length===1&&hits[0][0]===lo&&hits[0][1]===hi,'Ambiguous or touching opening')
 const gap=west-hi
 return {a,geometry:{widthMm:w,centreMm:x0,lo,hi,west,gap,y:c.hi,band:h.band,state:gap>0?'Positive gap':gap===0?'Contact':'Overlap'}}
}
function compile(x){
 const {a,geometry}=inspect(x)
 const start=performance.now(),v=prepareCurrentDesignCompile(a).plans({scaleDenominator:50}),compileMs=performance.now()-start
 need(v.status==='CANDIDATE_NOMINAL_PLAN_ONLY','Unexpected status')
 const f=v.plans.FIRST,svg=renderDrawingSceneV2Svg(f),ground=renderDrawingSceneV2Svg(v.plans.GROUND)
 const dims=[f.widthMm,f.heightMm],{widthMm,depthMm}=a.envelope
 const meta={snapshot:sha(a),scene:sha(f),...geometry,plan:sha(v),ground:hash(ground),groundScene:sha(v.plans.GROUND),first:hash(svg),dims,origin:[(dims[0]-widthMm/50)/2,(dims[1]+depthMm/50)/2],status:v.status,physicalAcceptance:false,archivedReceiptReusable:false}
 return {meta,svg,ground,compileMs}
}
const rooms=JSON.parse(read('receipts/source-snapshot.json')).data.coordinationDevelopment.rooms
function freeze(v){if(v&&typeof v==='object'){Object.freeze(v);Object.values(v).forEach(freeze)}return v}
const occupancy=freeze([...rooms.furniture.map(f=>({id:f.id,room:f.room,kind:'placed-body',plan:f.plan})),...rooms.emitters.map(e=>({id:e.id,room:e.room,kind:'selected-emitter-plan',plan:e.plan}))])
freeze(s)
function validate(t,x,r,v){
 const {meta:m}=t
 assert.deepEqual([r.version,r.rawDigest,r.snapshotDigest,r.sceneDigest,r.occupancyDigest,r.sourceReceiptSHA,r.status,r.physicalAcceptance,r.fullLayoutAccepted,r.archivedReceiptReusable],[v,hash(JSON.stringify(x)),m.snapshot,m.scene,sha(occupancy),rawSHA,'HOLD',false,false,false])
 assert.equal(r.checks.length,7)
 assert.deepEqual(r.unlocated,occupancy.filter(o=>!o.plan).map(o=>o.id))
 assert.equal(r.unlocated.length,5)
 const visible=occupancy.filter(o=>o.plan)
 assert.equal(visible.length,28)
 assert.deepEqual(r.checks.map(c=>c.door).sort(),x.storeys.FIRST.openings.filter(o=>o.kind==='door').map(o=>o.id).sort())
 for(const c of r.checks){
  assert.deepEqual(c.comparisons.map(o=>o.id),visible.map(o=>o.id))
  for(const q of c.comparisons){
   for(const k of [q.sweep,q.open])assert.ok(['INTERIOR_OVERLAP','DISJOINT','CONTACT_OR_TOLERANCE'].includes(k))
   assert.ok(Number.isFinite(q.openInteriorMM)&&q.openInteriorMM>=0)
  }
 }
}
assert.equal(process.version,'v24.24.0')
const cwd=home,files=new Map(),js=Object.create(null)
let revoked=false
const clients=new Set()
function revoke(){
 revoked=true
 for(const c of clients)c.end('data: revoked\n\n')
 clients.clear()
}
function stamp(path){
 const s=fs.lstatSync(path,{bigint:true})
 assert.ok(s.isFile()&&s.nlink===1n)
 return [s.dev,s.ino,s.ctimeNs,s.size,s.mode].join('/')
}
function pin(path,digest){
 const stamp0=stamp(path),b=fs.readFileSync(path)
 assert.equal(hash(b),digest);assert.equal(stamp(path),stamp0)
 files.set(path,{digest,stamp0})
 fs.watch(path,{persistent:false},revoke).on('error',revoke)
 return b.toString()
}
function verify(){
 try{
 boundary.check()
 assert.ok(!revoked)
 for(const [path,{digest,stamp0}] of files){
 assert.equal(hash(fs.readFileSync(path)),digest)
 assert.equal(stamp(path),stamp0)
 }
 }catch(e){revoke();throw e}
}
boundary.onDrift(revoke)
const rawSHA='2f36805faa35f00629cb09c3c5c709e71b185e0b45def15b910bc411b2b0b6e3'
pin(zip,'d8ac19399057b59ef99553d905861a5115ff706b551239b5e13bedda65ec47e4')
const ids=JSON.parse(pin(cwd+'/receipts/source-snapshot.json',rawSHA)).producers.sources
const list=pin(cwd+'/required.txt','60177dae02f3db81860447ca8f09efb7babfc93bafaebb658e9d27a2c7eb1ef7').trim().split('\n').filter(p=>p.endsWith('.ts')).sort()
assert.equal(new Set(list).size,28)
for(const p of list)pin(root+"/"+p,ids[p])
const required=JSON.parse(pin(cwd+'/required.json','911ff517cbdebb6b992a8054720f8bfd9014bbd01fcfb3f376fbecc1f91f5a2f'))
assert.equal(new Set(required).size,48)
for(const p of required)pin(cwd+'/'+p,ids[p])
pin(cwd+'/source/development-rooms.ts',ids['project/had/studies/architectural-datum-comparison/development-rooms.ts'])
const code=pin(cwd+'/witness.mjs','7927b099498f70fefba1da9c77112779d3f81f039d1a48c1b7d11e06409d48a4')+pin(cwd+'/barrier.mjs','1c93de7e06a651059b5ec3279ed3a39f927a6f45ea1d05558b06f40f2664150d')
// Static transform only. Each worker still reads and verifies the source it loads.
const preStart=performance.now(), baked=true
if(baked)for(const p of required.filter(p=>p.endsWith('.ts'))){
 const bytes=fs.readFileSync(cwd+'/'+p)
 assert.equal(hash(bytes),ids[p])
 js[p]=stripTypeScriptTypes(bytes.toString(),{mode:'transform'})
}
verify()
const transformText="stripTypeScriptTypes(bound(f.slice(root.length)).toString(),{mode:'transform'})"
assert.equal(code.split(transformText).length,2)
const source=baked?code.replace(transformText,'(bound(f.slice(root.length)),build[f.slice(root.length)])'):code
console.error(JSON.stringify({baked,transformMs:performance.now()-preStart,modules:Object.keys(js).length,transformHash:hash(JSON.stringify(js))}))
const program='const build=Object.freeze('+JSON.stringify(js)+');const boot=performance.now();'+source+`
assert.deepEqual([...loaded].sort(),${JSON.stringify(required.slice().sort())})
const loadMs=performance.now()-boot;process.send('ready')
process.once('message',({json,version,ticket})=>{
 const started=performance.now(),r=inspect(json),inspected=performance.now()
 const current=plan(admit(JSON.parse(json)),'FIRST',50)
 const planned=performance.now(),barrier=verifiedBed4Barrier(json,r,current)
 const verified=performance.now();guardPins()
 process.send({loadMs,inspectMs:inspected-started,sceneMs:planned-inspected,barrierMs:verified-planned,postPins:performance.now()-verified,diagnostic:performance.now()-started})
 const {swing,...joint}=r
 process.stdout.write(JSON.stringify({...joint,...swing,barrier,version,ticket}))
 process.disconnect()
})`
function prepare(){
 const start=performance.now()
 const child=spawn(process.execPath,['--no-warnings','--input-type=module','-'],{cwd,env:{},stdio:['pipe','pipe','inherit','ipc']})
 const spawnMs=performance.now()-start
 let raw='',bad=false,prepared,release,diagnostic
 child.on('message',m=>{if(m!=='ready')diagnostic=m})
 const ready=new Promise(r=>release=r)
 child.on('error',()=>{bad=true;release()})
 child.stdin.on('error',()=>{bad=true;release()})
 child.stdout.on('data',chunk=>{raw+=chunk;if(raw.length>3000000){bad=true;child.kill('SIGKILL')}})
 child.stdout.setEncoding('utf8')
 child.once('message',m=>{bad=bad||m!=='ready';prepared=performance.now()-start;release()})
 const end=new Promise(r=>child.once('close',status=>{release();r(status)}))
 child.stdin.end(program)
 return {child,end,async run(x,version,ticket){
 const timer=setTimeout(()=>child.kill('SIGKILL'),15000)
 try{
 const called=performance.now()
 await ready
 const available=performance.now()
 assert.ok(!bad&&prepared&&child.connected)
 verify()
 const sending=performance.now()
 child.send({json:JSON.stringify(x),version,ticket},err=>{if(err)child.kill('SIGKILL')})
 assert.equal(await end,0);assert.ok(!bad)
 return {report:JSON.parse(raw),pid:child.pid,prepared,worker:{spawnMs,...diagnostic,wait:available-called,age:called-start,consumePins:sending-available,roundTrip:performance.now()-sending}}
 }finally{clearTimeout(timer);if(child.exitCode===null)child.kill('SIGKILL')}
 }}
}
let standby
const base=compile(s)
assert.equal(base.meta.plan,'4fba134d92a438464cb4cb79dfb81c1d9af58464d3452d3d0f835e5903467f93')
async function trial(x,version,ticket){
 const first=performance.now()
 verify()
 const worker=standby||prepare()
 standby=null
 try{
 freeze(x);guard(x)
 const begin=performance.now()
 const result=worker.run(x,version,ticket).then(v=>({...v,ended:performance.now()}))
 result.catch(()=>{})
 await Promise.resolve()
 const refresh=performance.now()
 if(!revoked)standby=prepare()
 const drawing=performance.now(),t=compile(x),built=performance.now()
 assert.equal(t.ground,base.ground);assert.equal(t.meta.groundScene,base.meta.groundScene)
 if(stableJsonStringify(x)===stableJsonStringify(s)){assert.deepEqual(t.meta,base.meta);assert.equal(t.svg,base.svg)}
 const {report,pid,prepared,ended,worker:metrics}=await result;const checked=performance.now();verify();validate(t,x,report,version);assert.equal(report.ticket,ticket)
 assert.equal(report.groundDigest,t.meta.groundScene)
 assert.equal(report.principal.capGap,t.meta.gap)
 for(const k of ['sourceReceiptSHA','rawDigest','snapshotDigest','sceneDigest','wallsDigest','occupancyDigest','matDigest'])assert.equal(report[k],report.barrier[k])
 assert.equal(report.matDigest,sha(report.mat))
 assert.equal(report.barrier.status,'HOLD')
 t.meta.bedX=one(x.storeys.FIRST.openings,'FIRST/bed4-door').centreMm
 const stages={pid,prepared,...metrics,entry:begin-first,refresh:drawing-refresh,plan:built-drawing,parallel:checked-begin,tail:ended-built,bind:performance.now()-checked}
 return {stages,report,occupancy,meta:t.meta,svg:t.svg,compileMs:t.compileMs}
 }finally{
 if(worker.child.exitCode===null)worker.child.kill('SIGKILL')
 await worker.end
 }
}
{
 standby=prepare()
 let busy=false,queued
 async function serve(m,res,arrival){
 const queueMs=performance.now()-arrival
 busy=true
 try{if(res.destroyed)return
 const t=await trial(draft(+m[1],+m[2],+m[3]),+m[4],m[5]);t.stages.queueMs=queueMs;const body=JSON.stringify(t)
 verify();res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({body,digest:hash(body)}))}
 catch(e){console.error(e.message);res.writeHead(422).end()}
 finally{
 busy=false
 if(queued){const next=queued;queued=null;serve(...next)}
 }
 }
 const server=http.createServer((req,res)=>{
 const arrival=performance.now()
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff')
 const root='127.0.0.1:'+server.address().port
 if(req.headers.host!==root||req.method!=='GET'||(req.headers['sec-fetch-site']&&!['same-origin','none'].includes(req.headers['sec-fetch-site'])))return res.writeHead(403).end()
 res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src blob: data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
 if(req.url==='/watch'){
 res.writeHead(200,{'Content-Type':'text/event-stream'})
 try{verify()}catch{return res.end('data: revoked\n\n')}
 clients.add(res);res.on('close',()=>clients.delete(res));return res.write('data: pinned\n\n')
 }
 try { verify() } catch {
  return res.writeHead(503, {'Content-Type':'text/plain; charset=utf-8'}).end('Drawing withheld · source unavailable. Restart after verification.')
 }
 if(req.url==='/')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fs.readFileSync(home+'/index.html'))
 const m=request(req.url)
 if(!m)return res.writeHead(400).end()
 if(busy){if(queued)queued[1].writeHead(409).end();queued=[m,res,arrival]}
 else serve(m,res,arrival)
 })
 function stop(){ revoke(); server.close(); standby?.child.kill('SIGKILL'); server.closeAllConnections() }
 process.once('SIGTERM',stop)
 process.once('SIGINT',stop)
 server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port))
}

}
