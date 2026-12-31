// scripts/dev-feedback.mjs — draft, LOCAL feedback only.
import {execFileSync, spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,lstatSync,readdirSync,realpathSync,statSync} from 'node:fs'
import {resolve,relative,sep,dirname,isAbsolute} from 'node:path'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL,fileURLToPath} from 'node:url'
const DOCS=[
 'project/ccr/studies/working-house-comparison.json',
 'project/had/studies/plant-exchange-operation/existing.document.json',
 'project/had/studies/plant-exchange-operation/failing.document.json',
 'project/had/studies/plant-exchange-operation/wider.document.json',
 'project/ias/studies/removable-study-bay/request.json',
 'project/rwt/studies/failure-replay/existing.json',
 'project/rwt/studies/failure-replay/higher-rims.json',
 'project/rwt/studies/failure-replay/low-rims.json',
]
const HIST='compiler/reference-house/fixtures/stair-route-2d61c828.json'
const HIST_HASH='6d4668bc0fef2e9f687586f43a957f0884b7ddb5'
const ROOTS=['compiler/reference-house/current-design/','compiler/reference-house/georgian/','compiler/core/','compiler/architectural-drawing/','compiler/publication-drawing/','compiler/publication-drawing-v2/']
const EXTRA=[
 "compiler/reference-house/ade-plan.ts",
 "compiler/reference-house/construction-bay/opening-inspection.ts",
 "compiler/reference-house/internal-partitions.ts",
 "compiler/reference-house/units.ts",
 "compiler/units.ts",
 "project/bcr/studies/bay-interface-study.py",
 "project/ccr/studies/source-coverage.ts",
 "project/design-constraints.ts",
 "project/had/studies/closed_service_floor.py",
 "project/had/studies/inlet-maintenance.mjs",
 "project/had/studies/purge-window-interfaces.mjs",
 "project/had/studies/radiator-maintenance.mjs",
 "project/had/studies/store-discharge-release.mjs",
 "project/had/studies/store-exchange.mjs",
 "project/ias/studies/study-floor-handling.py",
 "project/ias/studies/study-furniture-motion.py",
 "project/ias/studies/study-structural-renewal.py",
 "project/ias/studies/workable-floor-tiles.mjs",
 "project/ias/studies/workable-lining-dimensions.mjs",
 "project/mat/studies/ring-roof-pitch-case.py",
 "project/oas/studies/study-dry-seam.mjs",
 "project/str/studies/current_finite_rc_joint.py",
 "project/str/studies/distributed_floor_compatibility.py",
 "project/str/studies/distributed_floor_views.py",
 "project/str/studies/dry_side_ground_section.py",
 "project/str/studies/finite_floor_contour.py",
 "project/str/studies/finite_joint_contact_trace.py",
 "project/str/studies/finite_joint_geometry.py",
 "project/str/studies/finite_joint_membrane_trace.py",
 "project/str/studies/finite_joint_normal_observer.py",
 "project/str/studies/finite_rc_joint_solid.py",
 "project/str/studies/perforated_floor_condensation.py",
 "project/str/studies/retained-contact.py",
 "project/str/studies/retained_component_geometry.py",
 "project/str/studies/retained_components.py",
 "project/str/studies/service_room_ground.py",
 "project/str/studies/vertical-floor-requirements.txt",
 "project/str/studies/vertical_floor_numerics.py",
 "project/str/studies/vertical_floor_plate.py",
 "project/str/studies/vertical_floor_views.py",
 "project/str/studies/vertical_rc_floor.py"
]
const DEFAULTS=[
 "project/ias/studies/crafted-study-handling-plan.json",
 "project/ias/studies/adaptable-study-lighting.json",
 "project/ias/studies/lighting-component-references.json",
 "project/ias/studies/first-lighting-lining-inputs.json",
 "project/str/studies/steel-precast-inputs.json"
]
const JOBS=['source-preflight','health','native','ground','finite','validate','publication','publication-preflight']
const TS=['--import','tsx','--test']
const VIEWER_OBSERVED=["project/ade/private-study/mixed-draft-editor.ts","project/ade/private-study/mixed-draft-plan-viewport.ts","project/ade/private-study/mixed-draft-plan-viewport.css","project/ade/private-study/mixed-draft-plan-viewport.test.ts","project/ade/private-study/mixed-draft-contract.ts","project/ade/private-study/mixed-draft-contract.test.ts","project/ade/private-study/mixed-draft-source.ts","project/ade/private-study/persistent-joined-wall-contract.ts","project/ccr/studies/plant-pavilion-v1.json"]
const TESTS=[
 {id:'ade-viewport-explicit',paths:[],args:[...TS,'project/ade/private-study/mixed-draft-plan-viewport.test.ts'],tier:'quick',minPass:9,strictFlat:true},
 {id:'ade-mixed-explicit',paths:[],args:[...TS,'project/ade/private-study/mixed-draft-contract.test.ts'],tier:'quick',minPass:5,strictFlat:true},
 {id:'identity', paths:['compiler/core/identity.ts','compiler/core/identity.test.ts'], args:[...TS,'compiler/core/identity.test.ts'], tier:'quick',minPass:4},
 {id:'ade-lock',paths:['project/ade/browser-editor/room-use-draft-lock.ts','project/ade/browser-editor/room-use-draft.ts','compiler/reference-house/room-use/intent.ts','project/ade/room-use-draft-lock.test.ts'],args:[...TS,'project/ade/room-use-draft-lock.test.ts'],tier:'quick',minPass:6},
 {id:'binding-control',paths:['scripts/current-engineering-bindings-preflight.mjs','scripts/current-engineering-bindings-preflight.test.mjs'],args:['--test','scripts/current-engineering-bindings-preflight.test.mjs'],tier:'quick',minPass:6},
 {id:'store-drain',paths:['compiler/reference-house/current-design/inlet-store-drain.ts','compiler/reference-house/current-design/inlet-store-drain-choice.ts','compiler/reference-house/current-design-inlet-store-drain.test.ts','project/had/studies/inlet-store-drain-candidate.json'],args:[...TS,'--test-name-pattern=^(source-bound factory lowest-point drain|actual low port, residual)','compiler/reference-house/current-design-inlet-store-drain.test.ts'],tier:'native-focus',minPass:2},
 {id:'floor-section',paths:['compiler/reference-house/current-design/structural-floor-section.ts','compiler/reference-house/current-design-floor-section.test.ts','project/str/studies/masonry-frame-a-proof.json'],args:[...TS,'--test-name-pattern=^floor section rejects stale source','compiler/reference-house/current-design-floor-section.test.ts'],tier:'native-focus',minPass:1},
]
const EXPECTED_NAMES={
 'ade-viewport-explicit':["common frame aligns ground model at 320px/600px without altering raw scale or origin","undo returns equal display width and larger alternative grows both frames together","display writes original unmodified SVG bytes and parent-only display styles","unequal panel widths and hidden panels use one common measured pixel scale","pair tracks unequal widths; disposal clears both; stale callbacks cannot revive","detachment, reparent and transient removal withhold both without waiting for resize","invalid padding or measurement at initialization or later withholds both","unsupported/failed observer construction or observe never leaves one drawing visible","invalid initial lifecycle refuses both; pagehide disposal and replacement cannot revive old drawing"],
 'ade-mixed-explicit':["one mixed editor matches direct compiler in both orders, all cursors and redo suffix","malformed, stale, other-session, unsupported IDs and adverse topology leave current mixed bytes unchanged","portable source-bound journal refuses forged document, unsupported/invalid redo suffix, duplicate fields","locked save preserves valid live base and refuses forged history before requesting lock or writing","same session and revision cannot relabel a different authored document for edit or history"],
 identity:[
  'canonical keys use code units, preserve Unicode spelling and obey JSON index-key order',
  'finite plain data retains canonical bytes, omitted optional fields and authored array order',
  'exceptional numbers have distinct identities and cannot alias authored sentinel shapes',
  'unsupported objects, values and cycles are rejected rather than losing information'
 ],
 'ade-lock':[
  'lock acquisition failure leaves the checkpoint untouched; retry rechecks the review under the lock',
  'a queued Keep retains the reviewed use even when its caller edits the nested intent',
  'a queued Keep cannot turn into Reset while the same review and checkpoint remain current',
  'a queued snapshot remains subject to exact raw comparison after grant',
  'unknown actions and stale intents reject by Promise before requesting a lock',
  'history actions read the discriminant once and never inspect an intent'
 ],
 'binding-control':[
  'exact inventory, historical fixture pin, canonical admission of all current documents',
  'every stale document refused, complete deterministic changed/added/removed maps',
  'inventory rejects missing, duplicate, unknown, nested, future schema and changed historical fixture',
  'malformed JSON, wrong blob, duplicate current keys, invalid binding map and stages refuse',
  'hidden index state, concealed family schema, escaped key and invalid UTF-8 are refused',
  'historical snapshot must actually retain canonical stale refusal'
 ],
 'store-drain':[
  'source-bound factory lowest-point drain/capped cock and preattached continuation clear actual cold state',
  'actual low port, residual, retained blank, air gap and missing or forged source controls reject without changing source duty'
 ],
 'floor-section':[
  'floor section rejects stale source, unsupported geometry, implicit stage creation and wrong semantic units before a solve'
 ]
}
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const sorted=s=>[...new Set(s)].sort()
const safe=p=>typeof p==='string'&&p.length>0&&!p.startsWith('/')&&!p.includes('\\')&&!/[\x00-\x1f\x7f\ufffd]/u.test(p)&&!p.startsWith('-')&&p.split('/').every(x=>x&&x!=='.'&&x!=='..')
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
function readBindings(docs,hash,inventory,strictInventory=false){
 const changes=[], errs=[], maps=new Map()
 for(const p of DOCS){
   const d=docs.get(p)
   if(!isObj(d)||d.schema!=='current-engineering-document/1'||!isObj(d.bindings)||!isObj(d.bindings.implementations)||!isObj(d.bindings.authoredDefaults)){errs.push(p+': missing/malformed saved binding document');continue}
   for(const g of ['implementations','authoredDefaults']){
     const group=d.bindings[g]
     const keys=Object.keys(group)
     if(strictInventory){const expected=sorted(g==='implementations'?[...inventory,...EXTRA]:DEFAULTS);if(JSON.stringify(sorted(keys))!==JSON.stringify(expected))errs.push(p+': '+g+' inventory changed, require reviewed map and canonical preflight')}
     if(keys.length===0){errs.push(p+': empty group '+g);continue}
     for(const k of keys){
       if(!safe(k)||typeof group[k]!=='string'||!/^[0-9a-f]{40}$/.test(group[k])){errs.push(p+': malformed binding '+k);continue}
       if(!maps.has(k))maps.set(k,hash(k))
       const actual=maps.get(k)
       if(actual!==group[k])changes.push({document:p,path:k,expected:group[k],actual})
     }
   }
   // New files under the six compiler implementation roots also alter sourceBindings().
   for(const k of inventory)if(!Object.hasOwn(d.bindings.implementations,k))changes.push({document:p,path:k,expected:null,actual:hash(k)})
 }
 let historical=hash(HIST)
 if(historical!==HIST_HASH)errs.push('Historical stale comparator changed; do not refresh: '+HIST)
 return {changes,errs,filesHashed:maps.size}
}

// Local observation only. Does not classify semantic disciplines, scan all
// saved documents, prove complete read/effect closure, or replace admission.
export function plan(paths,binding,mode='quick',explicit=[]){
 const recognized=new Set(['scripts/dev-feedback.mjs','project/control/dev-feedback.test.ts',...DOCS,...TESTS.flatMap(t=>t.paths)])
 const unknown=paths.filter(p=>!recognized.has(p))
 const requested=new Map(explicit.map(t=>[t.args.at(-1),t]))
 // Explicit curated file overrides invocation width only, never identity or mandatory leaves.
 const selected=TESTS.filter(t=>t.paths.some(x=>paths.includes(x))||requested.has(t.args.at(-1))).map(t=>{
  const req=requested.get(t.args.at(-1))
  return {...t,args:req?req.args:t.args,explicit:!!req,expectedNames:EXPECTED_NAMES[t.id],run:!!req||(unknown.length===0&&(mode==='native'||t.tier==='quick'))}
 })
 for(const e of explicit)if(!TESTS.some(t=>t.args.at(-1)===e.args.at(-1)))selected.push({...e,explicit:true,expectedNames:[],run:true})
 const knownUncovered=[]
 for(const t of selected.filter(t=>t.id==='ade-viewport-explicit'||t.id==='ade-mixed-explicit'))knownUncovered.push({path:t.args.at(-1),role:t.id,reason:'ADVISORY_ONLY__REAL_BROWSER_AND_FULL_PROOF_PENDING'})
 const obligations=paths.filter(p=>recognized.has(p)).map(path=>{
  if(DOCS.includes(path)){knownUncovered.push({path,reason:'RAW_BINDINGS_ONLY__SEMANTIC_DOCUMENT_ADMISSION_PENDING'});return{path,roles:[],disposition:'CANONICAL_DOCUMENT_PENDING'}}
  if(path==='scripts/dev-feedback.mjs'||path==='project/control/dev-feedback.test.ts'){knownUncovered.push({path,reason:'TOOL_CHANGE__SEPARATE_SELFTEST_AND_SOURCE_TEST_REQUIRED'});return{path,roles:[],disposition:'TOOL_TEST_PENDING'}}
  const roles=TESTS.filter(t=>t.paths.includes(path)).map(t=>t.id)
  for(const role of roles)if(!selected.some(t=>t.id===role&&t.run))knownUncovered.push({path,role,reason:unknown.length?'AUTO_SUPPRESSED_BY_UNKNOWN':'NATIVE_ROLE_DEFERRED'})
  return {path,roles,disposition:roles.every(id=>selected.some(t=>t.id===id&&t.run))?'FOCUSED_ROLE_PENDING':'UNCOVERED'}
 })
 return {schema:'ovid-local-feedback/1',disposition:'LOCAL_ONLY__NO_ADMISSION',changedPaths:paths,unknown,knownUncovered,obligations,binding,
  selected:selected.map(t=>({...t,state:t.run?'PENDING':'DEFERRED'})),
  pendingFreshProofs:{
   always:JOBS,source:'canonical clean-checkout engineering bindings preflight (all active docs and deliberately stale history)',
   health:'npm run check, then project-control and public-nomenclature checks',
   publication:'ordinary native/published/visual producer and canonical PR preflight jobs',
   specialised:'current workflow path/event predicates and protection policy decide; full manual replay remains available',
   binding:'if raw mismatch, review owning author input and recompute dependent HAD/IAS/RWT/CCR/output receipts; never hash-only refresh'
  },
  blocked:!!(unknown.length||knownUncovered.length||binding.changes.length||binding.errs.length||paths.length===0)
 }
}
export function explicitTest(file,scripts){
 if(!safe(file)||!/\.(?:test\.ts|test\.mjs)$/.test(file))throw Error('Require explicit repository-local .test.ts or .test.mjs path')
 const curated=TESTS.find(t=>t.args.at(-1)===file)
 if(curated) return {...curated,args:[...curated.args.filter(a=>!a.startsWith('--test-name-pattern='))],explicit:true,expectedNames:EXPECTED_NAMES[curated.id]}
 const seen=new Set(),commands=[]
 const visit=n=>{
  if(seen.has(n))return;seen.add(n)
  if(typeof scripts[n]!=='string')throw Error('Missing package script '+n)
  for(const part of scripts[n].split(' && ')){
   const alias=/^npm run ([a-z0-9:-]+)$/.exec(part)
   if(alias){visit(alias[1]);continue}
   const m=/^node (--import tsx )?--test ([A-Za-z0-9_./* -]+)$/.exec(part)
   if(m)commands.push({tsx:!!m[1],patterns:m[2].split(' ')})
  }
 }
 visit('test')
 const matches=commands.filter(({patterns})=>patterns.some(p=>{
  if(p===file)return true
  const m=/^([A-Za-z0-9_/.-]+)\/\*\.test\.(ts|mjs)$/.exec(p)
  return !!m&&file.startsWith(m[1]+'/')&&file.endsWith('.test.'+m[2])&&!file.slice(m[1].length+1).includes('/')
 }))
 if(matches.length!==1)throw Error('Not an unambiguous ordinary Node file invocation: '+file)
 return {id:'explicit:'+file,paths:[],args:[...(matches[0].tsx?TS:['--test']),file],tier:'explicit',minPass:1,explicit:true,expectedNames:[]}
}
export function parseTap(stdout,minPass,file='fixture.test.ts',expectedNames=[]){
 const counts={}
 for(const key of ['tests','pass','fail','cancelled','skipped','todo']){
  const rows=[...stdout.matchAll(new RegExp('^# '+key+' (\\d+)$','gm'))]
  if(rows.length!==1)return false
  counts[key]=Number(rows[0][1]);if(!Number.isSafeInteger(counts[key]))return false
 }
 // Require actual positive leaf names; empty-file wrapper is not a leaf.
 const positive=[...stdout.matchAll(/^\s*ok \d+ - (.+)$/gm)].map(m=>m[1])
   .filter(name=>!/\s+#\s*(?:SKIP|TODO)\b/i.test(name)&&name!==file&&!name.endsWith('/'+file))
 if(!positive.length||new Set(expectedNames).size!==expectedNames.length)return false
 return counts.tests===counts.pass+counts.skipped&&counts.pass>=minPass&&counts.fail===0&&counts.cancelled===0&&counts.todo===0
  &&expectedNames.every(name=>positive.filter(x=>x===name).length===1)
}
// Only the two curated ADE explicit roles opt into the Node 24 flat TAP shape.
 // Exact record framing refuses suite/parent rows, ambiguous, extra or skipped
 // leaves, and bootstrap wrappers. This is observation, not test provenance.
export function parseStrictFlatTap(stdout,expectedNames){
 if(typeof stdout!=='string'||!expectedNames.length||new Set(expectedNames).size!==expectedNames.length)return false
 const lines=stdout.split('\n'),n=expectedNames.length
 let i=0
 const take=expected=>lines[i++]===expected
 const duration=/^  duration_ms: \d+(?:\.\d+)?(?:e[+-]?\d+)?$/
 const summaryDuration=/^# duration_ms \d+(?:\.\d+)?(?:e[+-]?\d+)?$/
 if(!take('TAP version 13'))return false
 // Node's declaration order determines the top-level ordinal. The required
 // name set may be emitted in any order, but every name must appear once.
 const remaining=new Set(expectedNames)
 for(let ordinal=1;ordinal<=n;ordinal++){
  const prefix='# Subtest: ',line=lines[i++]
  if(typeof line!=='string'||!line.startsWith(prefix))return false
  const name=line.slice(prefix.length)
  if(!remaining.delete(name)||!take('ok '+ordinal+' - '+name)||!take('  ---')||
    !duration.test(lines[i++]??'')||!take("  type: 'test'")||!take('  ...'))return false
 }
 return remaining.size===0&&take('1..'+n)&&take('# tests '+n)&&take('# suites 0')&&
  take('# pass '+n)&&take('# fail 0')&&take('# cancelled 0')&&take('# skipped 0')&&take('# todo 0')&&
  summaryDuration.test(lines[i++]??'')&&take('')&&i===lines.length
}
const digest=b=>createHash('sha256').update(b).digest('hex')
const overrides=['NODE_OPTIONS','NODE_PATH','GIT_INDEX_FILE','GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_NAMESPACE','GIT_CONFIG','GIT_CONFIG_COUNT','GIT_CONFIG_PARAMETERS','GIT_PREFIX']
function refuseOverrides(env=process.env){
 const found=overrides.filter(k=>env[k]!==undefined&&env[k]!=='')
 if(found.length)throw Error('Unsupported runtime/Git override: '+found.join(', '))
}
function childEnvironment(env=process.env){
 refuseOverrides(env)
 const allowed=['PATH','HOME','USERPROFILE','TMPDIR','TMP','TEMP','LANG','LC_ALL','LC_CTYPE','TZ','SYSTEMROOT','VIRTUAL_ENV','TSX_DISABLE_CACHE']
 const kept=Object.fromEntries(allowed.filter(k=>env[k]!==undefined).map(k=>[k,env[k]]))
 return {...kept,OPENBLAS_NUM_THREADS:'1',OMP_NUM_THREADS:'1',PYTHONDONTWRITEBYTECODE:'1'}
}
function strictUtf8(raw){
 const s=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw)
 if(!Buffer.from(s).equals(raw))throw Error('Non-roundtrip UTF-8')
 return s
}
export function nulRecords(raw){
 if(!Buffer.isBuffer(raw))throw Error('Expected raw Git records')
 if(!raw.length)return[]
 if(raw.at(-1)!==0)throw Error('Incomplete NUL record')
 const s=strictUtf8(raw),rows=s.slice(0,-1).split('\0')
 if(rows.some(x=>!x.length))throw Error('Empty NUL record')
 return rows
}
const shaRe=/^[0-9a-f]{40}$/
export function observeGitIdentity({cwd=process.cwd(),baseArg='origin/main',env=process.env}={}){
 refuseOverrides(env)
 if(typeof baseArg!=='string'||!baseArg||baseArg.startsWith('-')||/[\x00-\x1f\x7f]/.test(baseArg))throw Error('Unsafe base ref')
 // No network, no optional locks, no fsmonitor/untracked-cache assistance.
 const g=(where,...a)=>execFileSync('git',['--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false',...a],{cwd:where,maxBuffer:64*1024*1024,env:childEnvironment(env)})
 const line=(where,...a)=>{const s=strictUtf8(g(where,...a));if(!s.endsWith('\n')||s.slice(0,-1).includes('\n'))throw Error('Unexpected Git line');return s.slice(0,-1)}
 const root=realpathSync(line(cwd,'rev-parse','--show-toplevel'))
 const git=(...a)=>g(root,...a),gitLine=(...a)=>line(root,...a)
 const sha=gitLine('rev-parse','HEAD'),base=gitLine('rev-parse','--verify',baseArg+'^{commit}'),mb=gitLine('merge-base',base,sha)
 if(![sha,base,mb].every(v=>shaRe.test(v)))throw Error('Cannot resolve local commit identities')
 const gitDir=realpathSync(gitLine('rev-parse','--absolute-git-dir'))
 const rawIndex=resolve(root,gitLine('rev-parse','--git-path','index')),indexPath=realpathSync(rawIndex)
 if(indexPath!==rawIndex||!lstatSync(indexPath).isFile())throw Error('Nonregular Git index')
 const flags=git('ls-files','-v','-z'),stages=git('ls-files','--stage','-z')
 const frows=nulRecords(flags),srows=nulRecords(stages),stageNames=new Set()
 for(const row of frows)if(!row.startsWith('H ')||!safe(row.slice(2)))throw Error('Hidden or unsafe index flags')
 for(const row of srows){
  const m=/^([0-7]{6}) ([0-9a-f]{40}) ([0-3])\t([\s\S]+)$/.exec(row)
  if(!m||m[3]!=='0'||!['100644','100755','120000','160000'].includes(m[1])||!safe(m[4])||stageNames.has(m[4]))throw Error('Unmerged, malformed, or unsafe stage record')
  stageNames.add(m[4])
 }
 // Role-specific names plus raw diff identities: staged object/mode edits can
 // change while union names and visible working-tree bytes stay equal.
 const common=['--no-renames','--no-ext-diff','--no-textconv']
 const specs={committed:[mb,sha],staged:['--cached',sha],unstaged:[]}
 const roleSets={},roleRaw={}
 for(const [name,argv] of Object.entries(specs)){
  const n=git('diff',...common,'--name-only','-z',...argv,'--'),raw=git('diff',...common,'--raw','-z','--abbrev=40',...argv,'--')
  roleSets[name]=sorted(nulRecords(n));roleRaw[name]=digest(raw)
 }
 const u=git('ls-files','--others','--exclude-standard','-z')
 roleSets.untracked=sorted(nulRecords(u));roleRaw.untracked=digest(u)
 const paths=sorted(Object.values(roleSets).flat())
 if(!paths.every(safe))throw Error('Unsafe changed path')
 return {root,gitDir,indexPath,sha,base,mb,paths,roleSets,roleRaw,indexStageDigest:digest(stages),indexFlagsDigest:digest(flags),indexEntries:srows.length}
}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const obsKeys=['root','gitDir','indexPath','sha','base','mb','paths','roleSets','roleRaw','indexStageDigest','indexFlagsDigest','indexEntries','fingerprint','runtime']
export function compareObservation(a,b){return obsKeys.filter(k=>!equal(a[k],b[k]))}
export function sameObservation(a,b){return compareObservation(a,b).length===0}
function runtimeObservation(root,fingerprint,env,mode){
 const req=createRequire(resolve(root,'package.json'))
 function identify(p){const real=realpathSync(p),s=lstatSync(real);if(!s.isFile())throw Error('Runtime entry nonregular: '+p)
  return {path:real,bytes:s.size,sha256:digest(readFileSync(real))}
 }
 let tsx={state:'UNAVAILABLE'}
 try{
  const p=req.resolve('tsx/package.json'),meta=JSON.parse(readFileSync(p,'utf8')),entry=meta.exports?.['.']
  const esm=typeof entry==='string'?entry:typeof entry?.import==='string'?entry.import:entry?.import?.default??entry?.default
  if(typeof esm!=='string')throw Error('Unknown TSX import entry')
  const reqTsx=createRequire(p),esbuildPackage=reqTsx.resolve('esbuild/package.json'),esMeta=JSON.parse(readFileSync(esbuildPackage,'utf8'))
  const binaryPackage=createRequire(esbuildPackage).resolve('@esbuild/'+process.platform+'-'+process.arch+'/package.json')
  tsx={state:'OBSERVED_NOT_AUTHENTICATED',version:meta.version,package:identify(p),resolvedRequire:identify(req.resolve('tsx')),
    resolvedImport:identify(resolve(dirname(p),esm)),
    esbuild:{version:esMeta.version,package:identify(esbuildPackage),entry:identify(reqTsx.resolve('esbuild')),platformBinary:identify(resolve(dirname(binaryPackage),'bin','esbuild'))}}
 }catch(e){tsx={state:'UNAVAILABLE_OR_UNRECOGNISED',reason:e.code??e.name}}
 return {node:{path:realpathSync(process.execPath),version:process.version},tool:import.meta.url.startsWith('file:')?identify(fileURLToPath(import.meta.url)):null,lock:fingerprint['package-lock.json']??null,tsx,
  allowedChildEnvironmentKeys:sorted(Object.keys(childEnvironment(env))),childEnvironmentDigest:digest(Buffer.from(JSON.stringify(childEnvironment(env)))),mode}
}
export function readWorkingTree({cwd=process.cwd(),baseArg='origin/main',requestedTests=[],mode='quick',env=process.env}={}){
 const observed=observeGitIdentity({cwd,baseArg,env}),{root,paths}=observed
 const regular=p=>{const f=resolve(root,p);try{
   const real=realpathSync(f),rel=relative(root,real)
   if(!rel||rel==='..'||rel.startsWith('..'+sep)||real!==f||!lstatSync(f).isFile())throw Error('Nonregular or aliased source '+p)
   const s=lstatSync(real);return {bytes:readFileSync(f),mode:s.mode&0o7777}
 }catch(e){if(e.code==='ENOENT')return null;throw e}}
 const memo=new Map()
 const inspect=p=>{if(!safe(p))throw Error('Unsafe source path');if(!memo.has(p)){const b=regular(p);memo.set(p,b===null?null:{blob:blob(b.bytes),sha256:digest(b.bytes),mode:b.mode})}return memo.get(p)}
 const hash=p=>inspect(p)?.blob??null
 const walk=dir=>{const base=resolve(root,dir);if(realpathSync(base)!==base)throw Error('Aliased implementation root '+dir);return readdirSync(base,{withFileTypes:true}).flatMap(e=>{
   const p=dir+e.name;if(e.isSymbolicLink())throw Error('Symlink in implementation root '+p)
   return e.isDirectory()?walk(p+'/'):e.isFile()&&p.endsWith('.ts')&&!p.endsWith('.test.ts')?[p]:[]
 })}
 const inventory=sorted(ROOTS.flatMap(walk)),docs=new Map()
 for(const p of DOCS){const b=regular(p);if(b!==null){const text=strictUtf8(b.bytes),d=JSON.parse(text);if(text!==JSON.stringify(d,null,2)+'\n')throw Error('Noncanonical saved bytes '+p);docs.set(p,d)}}
 const binding=readBindings(docs,hash,inventory,true)
 const fingerprint=Object.fromEntries(sorted([...memo.keys(),...paths,...DOCS,'package.json','package-lock.json','.nvmrc','tsconfig.json',...TESTS.flatMap(t=>t.paths),...VIEWER_OBSERVED,...requestedTests]).map(p=>[p,inspect(p)]))
 const runtime=runtimeObservation(root,fingerprint,env,mode)
 return {...observed,binding,fingerprint,runtime,packageScripts:JSON.parse(strictUtf8(regular('package.json').bytes)).scripts}
}
export function finalRoleResults(rows,drift,dry=false){
 return rows.map(row=>{
  if(dry)return {...row,evidence:'PLAN_ONLY__NO_TEST_EXECUTION',positive:false}
  if(row.evidence==='SUBPROCESS_PASSED_PENDING_OBSERVATION')return {...row,evidence:drift.length?'INVALIDATED_SOURCE_ENDPOINT_DRIFT':row.tier==='explicit'?'EXPLICIT_TEST_PASS_OBSERVED_UNCHANGED_LOCAL_ONLY':'OBSERVED_UNCHANGED_LOCAL_ONLY',positive:!drift.length}
  return {...row,positive:false}
 })
}
export function childRun(args,{cwd,env,budgetMs}){
 if(process.platform==='win32')throw Error('Local bounded process group unavailable on Windows; use --plan')
 return new Promise(resolveResult=>{
  const proc=spawn(process.execPath,args,{cwd,env,detached:true,stdio:['ignore','pipe','pipe']})
  let out=[],err=[],size=0,reason=null,finished=false,terminating=false,killTimer,hardTimer,probeTimer,closed=null,killAttempted=false
  const groupSignal=s=>{try{if(!proc.pid)return false;process.kill(-proc.pid,s);return true}catch(e){
   if(e.code==='ESRCH')return false
   reason=(reason??'LOCAL_GROUP_SIGNAL_FAILED')+'; '+String(e);return null
  }}
  const done=(status,signal)=>{
   if(finished)return;finished=true;clearTimeout(timer);clearTimeout(killTimer);clearTimeout(hardTimer);clearTimeout(probeTimer)
   resolveResult({status,signal,error:reason,stdout:Buffer.concat(out).toString('utf8'),stderr:Buffer.concat(err).toString('utf8')})
  }
  const checkCleanup=()=>{
   if(finished||!killAttempted)return
   if(groupSignal(0)===false&&closed){done(closed.status,closed.signal);return}
   probeTimer=setTimeout(checkCleanup,50)
  }
  const forceKill=()=>{killAttempted=true;groupSignal('SIGKILL');checkCleanup()}
  const terminate=why=>{
   if(terminating||finished)return
   terminating=true;reason=reason??why;clearTimeout(timer);groupSignal('SIGTERM')
   // A leader closing its pipes does not establish that its process group is dead.
   // Keep the SIGKILL and group recheck alive after close, even for nonzero exits.
   killTimer=setTimeout(forceKill,500)
   hardTimer=setTimeout(()=>{
    groupSignal('SIGKILL')
    if(groupSignal(0)!==false)reason+='; LOCAL_GROUP_ABSENCE_NOT_CONFIRMED'
    proc.stdout.destroy();proc.stderr.destroy();proc.unref()
    done(closed?.status??null,closed?.signal??'SIGKILL')
   },2000)
  }
  const timer=setTimeout(()=>terminate('LOCAL_BUDGET_EXPIRED'),budgetMs)
  const chunk=target=>b=>{size+=b.length;if(size>16*1024*1024){terminate('LOCAL_OUTPUT_BOUND_EXCEEDED');return}target.push(b)}
  proc.stdout.on('data',chunk(out));proc.stderr.on('data',chunk(err))
  proc.on('error',e=>{reason=reason??String(e);terminate(reason)})
  proc.on('close',(status,signal)=>{
   closed={status,signal}
   if(terminating)return
   if(groupSignal(0)!==false){terminate('LOCAL_PROCESS_GROUP_REMAINED_AFTER_CLOSE');return}
   done(status,signal)
  })
 })
}

export async function executeFeedback({initial,p,dry=false,observe,run,onPending=()=>{},now=()=>performance.now()}){
 const rows=p.selected.map(t=>({id:t.id,tier:t.tier,explicit:t.explicit,expectedNames:t.expectedNames,
  evidence:t.run?'PENDING_NOT_EXECUTED':'DEFERRED_NOT_EXECUTED'}))
 const drift=[]
 let failed=false
 const started=now(),limit=initial.runtime?.mode==='native'?180000:60000
 function check(phase){
  try{const after=observe();const keys=compareObservation(initial,after)
   if(keys.length)drift.push({phase,keys})
  }catch(e){drift.push({phase,refused:e.message})}
  return drift.length===0
 }
 if(!dry){
  for(let i=0;i<p.selected.length;i++){
   const t=p.selected[i];if(!t.run)continue
   if(!check('before:'+t.id))break
   if(!initial.fingerprint[t.args.at(-1)]){
    rows[i].evidence='PENDING_MISSING_TEST';break
   }
   if(t.args.includes('tsx')&&initial.runtime?.tsx?.state!=='OBSERVED_NOT_AUTHENTICATED'){
    rows[i].evidence='PENDING_UNRECOGNISED_TSX_RUNTIME';break
   }
   const ms=limit-(now()-started)
   if(ms<=0){rows[i].evidence='PENDING_LOCAL_BUDGET_EXHAUSTED';break}
   const args=[...t.args.slice(0,-1),'--test-reporter=tap',t.args.at(-1)],s=now()
   let r;try{r=await run(args,{cwd:initial.root,budgetMs:ms})}catch(e){r={status:null,signal:null,error:String(e),stdout:'',stderr:''}}
   const passed=!r.error&&r.status===0&&(t.strictFlat?parseStrictFlatTap(r.stdout??'',t.expectedNames):parseTap(r.stdout??'',t.minPass,t.args.at(-1),t.expectedNames))
   rows[i]={...rows[i],status:r.status,signal:r.signal??null,seconds:(now()-s)/1000,error:r.error??null,evidence:passed?'SUBPROCESS_PASSED_PENDING_OBSERVATION':'NONPOSITIVE'}
   failed ||= !passed
   onPending(rows[i],r)
   const unchanged=check('after:'+t.id)
   if(!passed||!unchanged)break
  }
  check('final')
 }
 const final=finalRoleResults(rows,drift,dry)
 const pending=p.selected.filter((t,i)=>t.run&&!final[i].positive).map(t=>t.id)
 const uncovered=p.obligations.flatMap(o=>o.roles.filter(role=>!final.some(t=>t.id===role&&t.positive)).map(role=>({path:o.path,role,reason:'ROLE_RESULT_NOT_POSITIVE'})))
 const blocked=!!(p.blocked||pending.length||uncovered.length||drift.length||!final.some(r=>r.positive))
 const exit=dry?2:failed?1:blocked?2:0
 return {schema:'ovid-local-feedback-result/1',disposition:dry?'PLAN_ONLY__NO_TESTS_EXECUTED':'LOCAL_ONLY__NO_ADMISSION',observedEndpointIdentityOnly:true,
  immutableSource:false,completeReadEffectClosure:false,allProtectedFreshPending:JOBS,roles:final,knownUncovered:[...p.knownUncovered,...uncovered],pending,unknown:p.unknown,drift,blocked,exit}
}
export function runSelftest(){
 let h='a'.repeat(40),n='b'.repeat(40),file='compiler/reference-house/current-design/inlet-store-drain.ts'
 const wanted=new Map(DOCS.map(p=>[p,{schema:'current-engineering-document/1',bindings:{implementations:{[file]:h},authoredDefaults:{'example.json':h}}}]))
 let b=readBindings(wanted,p=>p===HIST?HIST_HASH:p===file?n:h,[file])
 assert.equal(b.changes.length,8);assert.equal(plan([file],b).blocked,true)
 b=readBindings(wanted,p=>p===HIST?HIST_HASH:h,[file])
 const id='compiler/core/identity.test.ts',floor='compiler/reference-house/current-design-floor-section.test.ts',tool='scripts/dev-feedback.mjs'
 assert.equal(plan([id],b).blocked,false)
 assert.equal(plan([id],b).selected[0].run,true)
 assert.equal(plan(['new-unknown.ts'],b).blocked,true)
 assert.equal(plan([],b).blocked,true)
 for(const path of [DOCS[0],floor,tool]){
  const p=plan([id,path],b)
  assert.equal(p.blocked,true);assert.equal(p.unknown.length,0)
  assert.ok(p.knownUncovered.some(o=>o.path===path))
 }
 const scripts={test:'npm run x',x:'node --import tsx --test compiler/core/*.test.ts compiler/reference-house/*.test.ts'}
 const explicit=explicitTest(id,scripts)
 const selected=plan([id,'new-unknown.ts'],b,'quick',[explicit]).selected.find(x=>x.id==='identity')
 assert.equal(selected.run,true);assert.equal(selected.minPass,4);assert.deepEqual(selected.expectedNames,EXPECTED_NAMES.identity)
 assert.equal(plan([id,'new-unknown.ts'],b,'quick',[explicit]).blocked,true)
 assert.equal(plan([id,'new-unknown.ts'],b).selected[0].run,false)
 const ef=explicitTest(floor,scripts)
 assert.equal(ef.args.some(a=>a.startsWith('--test-name-pattern=')),false)
 assert.equal(ef.minPass,1);assert.equal(ef.expectedNames.length,1)
 assert.equal(plan([file],b,'native').selected[0].run,true)
 assert.equal(plan([file],b,'quick').blocked,true)
 assert.equal(readBindings(wanted,p=>p===HIST?HIST_HASH:h,[file,'compiler/core/new.ts']).changes.length,8)
 assert.equal(readBindings(wanted,p=>p===HIST?null:h,[file]).errs.length,1)
 wanted.delete(DOCS[0]);assert.equal(readBindings(wanted,p=>p===HIST?HIST_HASH:h,[file]).errs.length,1)
 assert.throws(()=>explicitTest('compiler/core/deep/identity.test.ts',scripts))
 const good='ok 1 - actual leaf\n# tests 1\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n'
 assert.equal(parseTap(good,1,'fixture.test.ts',['actual leaf']),true)
 assert.equal(parseTap(good,4,id,EXPECTED_NAMES.identity),false)
 assert.equal(parseTap(good.replace('actual leaf','fixture.test.ts'),1,'fixture.test.ts'),false)
 assert.equal(parseTap(good.replace('actual leaf','other leaf'),1,'fixture.test.ts',['actual leaf']),false)
 assert.equal(parseTap(good.replace('ok 1 - actual leaf','ok 1 - actual leaf\nok 2 - actual leaf'),1,'fixture.test.ts',['actual leaf']),false)
 assert.equal(parseTap('# tests 1\n# pass 0\n# fail 0\n# cancelled 0\n# skipped 1\n# todo 0\n',1),false)
 assert.throws(()=>nulRecords(Buffer.from([0xff,0])))
 assert.throws(()=>nulRecords(Buffer.from('no final nul')))
 assert.deepEqual(nulRecords(Buffer.from('one\0two\0')),['one','two'])
 const pending=[{tier:'quick',evidence:'SUBPROCESS_PASSED_PENDING_OBSERVATION'}]
 assert.equal(finalRoleResults(pending,[])[0].evidence,'OBSERVED_UNCHANGED_LOCAL_ONLY')
 assert.equal(finalRoleResults(pending,[{phase:'after',keys:['indexStageDigest']}])[0].positive,false)
 assert.equal(finalRoleResults(pending,[],true)[0].positive,false)
 console.log('V3 planner, curated preservation, role coverage, positive TAP and observation fixtures passed; LOCAL_ONLY, no full validation claimed')
}
export async function main(args=process.argv.slice(2)){
 try{
  if(args.length===1&&args[0]==='--selftest'){runSelftest();return 0}
  let baseArg='origin/main',mode='quick',dry=false,requestedTests=[]
  for(let i=0;i<args.length;i++){const a=args[i];if(a==='--base'){baseArg=args[++i];if(!baseArg||baseArg.startsWith('-'))throw Error('Missing or unsafe --base')}
   else if(a==='--native-focus')mode='native';else if(a==='--test-file'){const f=args[++i];if(!f||!safe(f))throw Error('Missing or unsafe --test-file');requestedTests.push(f)}
   else if(a==='--plan')dry=true;else throw Error('Unexpected argument '+a)}
  const env=process.env,observe=()=>readWorkingTree({baseArg,cwd:process.cwd(),requestedTests,mode,env})
  const start=performance.now(),w=observe(),p=plan(w.paths,w.binding,mode,sorted(requestedTests).map(f=>explicitTest(f,w.packageScripts)))
  console.log(JSON.stringify({...p,head:w.sha,base:w.base,mergeBase:w.mb,indexStageDigest:w.indexStageDigest,indexFlagsDigest:w.indexFlagsDigest,roleSets:w.roleSets,roleRaw:w.roleRaw,runtime:w.runtime,planMs:performance.now()-start},null,2))
  const result=await executeFeedback({initial:w,p,dry,observe,run:(a,o)=>childRun(a,{...o,env:childEnvironment(env)}),
   onPending:(r,output)=>{process.stdout.write(output.stdout??'');process.stderr.write(output.stderr??'');console.log(JSON.stringify({test:r.id,status:r.status,signal:r.signal,error:r.error,seconds:r.seconds,evidence:r.evidence,authoritative:false}))}})
  console.log(JSON.stringify(result,null,2))
  console.log(result.disposition+'; endpoint observations only, all required fresh CI pending; exit '+result.exit)
  return result.exit
 }catch(e){console.error('LOCAL_ONLY__REFUSED: '+e.message+'; ordinary fresh jobs still due: '+JOBS.join(', '));return 2}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)process.exitCode=await main()
