// Combined Q1 v2, private pure contract. No provider or Git authentication solely by invoking these functions.
import {createHash} from 'node:crypto'
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),need=(x,m)=>{if(!x)throw Error(m)}
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const keys=(o,k)=>rec(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x))
const git=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x),sha=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x),id=x=>typeof x==='string'&&/^[1-9][0-9]*$/.test(x)
const digest=b=>createHash('sha256').update(b).digest('hex')
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const reviewed={commit:'77a457e52ed91498c00b811cfe4cc292676625b9',tree:'bb6bdf1b87c2e5c880b689a655bce30948d01581',packageBlob:'e26920dd2c4f54ee65ecbf5ccaae62c29bc31064',lockBlob:'26468c355e680d8b25d5e8047813014225976ab4'}
const PINS={
 package:['f13919dc3fdd8a6e2a5dc230b573f0d053e12258ad0f8af42dfdddd8de2e99ca',reviewed.packageBlob],
 lock:['f84c7e43144cc1e3d2a5537f9b25143188e9c37dae0b660befc9342dbdb02fa8',reviewed.lockBlob],
 rhReview:['65b5e675a64c4bbbf0b9bf19fb08f83a3165fb4b998c676650e57a078d7de1c8','6d7a2db79b81d77704c6abe273a4044a54f6debc'],
 strManifest:['27c23a6ed0f5c20a4ba1749fc77a5c751424b461506abbe39e8572a6f945d3b3','8ca1fb8ebf598ca01c69a8faa054628ab944bbac']
}
const CORE=['core-a','core-b','core-c','core-oracle'],STR=['str-1','str-2','str-3','str-4','str-5','str-oracle'],RHIDS=['rh-1','rh-2','rh-3','rh-4','rh-oracle'],ALL=[...CORE,...STR,...RHIDS,'monolith']
const workflowPath='.github/workflows/shadow-core-str-rh-q1.yml'
// Mandatory topology files under distinct namespaces. These paths are the
// proposed adapter contract, NOT authorization or an assertion they exist at W.
const mandatory=[workflowPath,...[
 ['core',['partition-planner.mjs','shadow-receipt-core.mjs','shadow-runner.mjs','shadow-test-reporter.mjs','shadow-aggregate.mjs']],
 ['rh',['weighted-rh-q1.mjs','weighted-rh-q1-reviewed.json','partition-planner.mjs','shadow-receipt-core.mjs','shadow-runner.mjs','shadow-test-reporter.mjs','shadow-aggregate.mjs']],
 ['str',['str-manifest.json','str-contract.mjs','str-reporter.mjs','str-runtime.mjs','str-runner.mjs']],
 ['shared',['combined-role-contract.mjs','source-basis.mjs','provider-auth.mjs','archive-decoder.mjs','monolith-runner.mjs','combined-aggregate.mjs']]
].flatMap(([d,names])=>names.map(n=>'scripts/ci-shadow/q1-combined/'+d+'/'+n))].sort()
function requireRaw(bytes,pin,label){
 need(Buffer.isBuffer(bytes)&&bytes.length>0&&digest(bytes)===pin[0]&&blob(bytes)===pin[1],'Raw reviewed source bytes differ: '+label)
 return bytes
}
function parseRaw(bytes,pin,label){
 const b=requireRaw(bytes,pin,label)
 const raw=b.toString('utf8')
 need(Buffer.from(raw,'utf8').equals(b),'Noncanonical UTF8: '+label)
 return JSON.parse(raw)
}
// The raw approval file is external to W. Its expected digest is supplied by
// separately reviewed external authorization after W exists, not by a receipt,
// candidate source, plan or default literal. The actual Git observations and
// actual committed helper bytes are independent runtime inputs.
function verifyBasis(b,basisBytes,approvedBasisSHA,approvalBytes,externallyApprovedSHA,addedBytes){
 need(keys(b,['reviewed','executed','ancestry','changes'])&&eq(b.reviewed,reviewed),'Wrong reviewed base')
 need(sha(approvedBasisSHA)&&Buffer.isBuffer(basisBytes)&&digest(basisBytes)===approvedBasisSHA&&basisBytes.toString('utf8')===JSON.stringify(b)+'\n'&&Buffer.from(basisBytes.toString('utf8'),'utf8').equals(basisBytes),'Unapproved/noncanonical selected execution basis bytes')
 const e=b.executed
 need(keys(e,Object.keys(reviewed))&&Object.values(e).every(git)&&e.packageBlob===reviewed.packageBlob&&e.lockBlob===reviewed.lockBlob,'Executed dependencies/source differ')
 need(e.commit!==reviewed.commit&&e.tree!==reviewed.tree&&b.ancestry===true,'Missing independently observed descendant execution identity')
 need(sha(externallyApprovedSHA)&&Buffer.isBuffer(approvalBytes)&&digest(approvalBytes)===externallyApprovedSHA,'Unapproved external resulting source manifest bytes')
 const raw=approvalBytes.toString('utf8'),a=JSON.parse(raw)
 need(Buffer.from(raw,'utf8').equals(approvalBytes)&&raw===JSON.stringify(a)+'\n','External approval JSON must be canonical')
 need(keys(a,['schema','reviewed','executed','additions'])&&a.schema==='combined-q1-execution-basis/2'&&eq(a.reviewed,reviewed)&&eq(a.executed,e),'External approval scope/identity differs')
 const valid=x=>keys(x,['path','status','oldBlob','newBlob','mode','rawSHA256'])&&typeof x.path==='string'&&
   (x.path===workflowPath||/^scripts\/ci-shadow\/q1-combined\/(?:core|str|rh|shared)\/[A-Za-z0-9_.-]+$/.test(x.path))&&x.status==='A'&&x.oldBlob===null&&git(x.newBlob)&&x.mode==='100644'&&sha(x.rawSHA256)
 need(Array.isArray(a.additions)&&a.additions.every(valid)&&eq(a.additions.map(x=>x.path),[...new Set(a.additions.map(x=>x.path))].sort()),'Invalid externally approved additions')
 need(mandatory.every(path=>a.additions.some(x=>x.path===path)),'Incomplete resulting workflow/helper inventory')
 const changes=a.additions.map(({rawSHA256,...x})=>x)
 need(Array.isArray(b.changes)&&eq(b.changes,changes),'Unexpected independently observed resulting Git diff')
 need(addedBytes instanceof Map&&eq([...addedBytes.keys()].sort(),a.additions.map(x=>x.path)),'Missing/extra independently observed resulting helper bytes')
 for(const x of a.additions)requireRaw(addedBytes.get(x.path),[x.rawSHA256,x.newBlob],x.path)
 return {executed:e,executionBasisSHA:approvedBasisSHA,approvalSHA:externallyApprovedSHA}
}
const RH=/^compiler\/reference-house\/[A-Za-z0-9_.-]+\.test\.ts$/
const ST=/^project\/str\/studies\/[A-Za-z0-9_.-]+\.test\.mjs$/
const cmp=(a,b)=>a<b?-1:a>b?1:0
const model=rows=>{
  const slots=[0,0,0]
  for(const r of [...rows].sort((a,b)=>cmp(a[0],b[0]))){
    const i=slots.indexOf(Math.min(...slots))
    slots[i]+=r[4]+5000
  }
  return Math.max(...slots)
}
const vector=lanes=>lanes.map(model).sort((a,b)=>b-a)
const better=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]<b[i];return false}
function partition(review){
  let lanes=Array.from({length:4},()=>[]),sums=[0,0,0,0]
  const rows=review.rows.filter(r=>RH.test(r[0]))
  for(const r of [...rows].sort((a,b)=>b[4]-a[4]||cmp(a[0],b[0]))){
    const k=sums.indexOf(Math.min(...sums))
    lanes[k].push(r);sums[k]+=r[4]+5000
  }
  // Advisory model only: three lexical Node slots, 5s assumed startup per file.
  // Strictly decreasing descending vector; bounded deterministic first tie.
  for(let iter=0;iter<64;iter++){
    const current=vector(lanes),worst=lanes.map(model).indexOf(current[0])
    let best=current,chosen=null
    for(const r of [...lanes[worst]].sort((a,b)=>cmp(a[0],b[0]))){
      if(lanes[worst].length<2)continue
      for(let to=0;to<4;to++){
        if(to===worst)continue
        const next=lanes.map(x=>x.slice())
        next[worst]=next[worst].filter(x=>x!==r);next[to].push(r)
        const v=vector(next)
        if(better(v,best)){best=v;chosen=next}
      }
    }
    if(!chosen)break
    lanes=chosen
  }
  return lanes.map((rows,i)=>({id:'rh-'+(i+1),files:rows.map(r=>r[0]).sort(cmp),modelMs:model(rows)}))
}

function packetSources(raw){
 need(keys(raw,['package','lock','rhReview','strManifest']),'Missing/extra independently observed raw reviewed sources')
 const pkg=parseRaw(raw.package,PINS.package,'package.json').scripts
 requireRaw(raw.lock,PINS.lock,'package-lock.json')
 const review=parseRaw(raw.rhReview,PINS.rhReview,'RH review')
 const str=parseRaw(raw.strManifest,PINS.strManifest,'STR manifest')
 need(review.schema==='ci-health-weighted-rh-q1-review/1'&&review.authority==='shadow-only'&&review.reviewedBase===reviewed.commit&&review.reviewedTree===reviewed.tree&&review.packageBlob===reviewed.packageBlob&&review.lockBlob===reviewed.lockBlob,'RH raw review source differs')
 need(eq(review.columns,['path','blob','mode','size','durationMs-or-null'])&&Array.isArray(review.rows)&&review.rows.length===320&&eq(review.rows.map(r=>r[0]),[...new Set(review.rows.map(r=>r[0]))].sort(cmp))&&review.rows.every(r=>Array.isArray(r)&&r.length===5&&git(r[1])&&r[2]==='100644'&&Number.isSafeInteger(r[3])&&r[3]>0&&((RH.test(r[0])&&Number.isSafeInteger(r[4])&&r[4]>=0)||(ST.test(r[0])&&r[4]===null))),'RH source row inventory differs')
 const rh=review.rows.filter(r=>RH.test(r[0])),st=review.rows.filter(r=>ST.test(r[0]))
 need(rh.length===256&&st.length===64,'RH/STR inventory counts differ')
 need(str.schema==='str-q1-manifest/2'&&eq(str.source,reviewed)&&str.oracle==='str-oracle'&&eq(str.tests.map(t=>[t.file,t.blob]),st.map(r=>r.slice(0,2))),'STR raw manifest/review source mismatch')
 const allNames=[]
 for(const t of str.tests){
   need(keys(t,['file','blob','names','locations'])&&Array.isArray(t.names)&&t.names.length>0&&Array.isArray(t.locations)&&t.locations.length===t.names.length&&t.names.every(n=>typeof n==='string'&&n.length>0)&&t.locations.every(loc=>Array.isArray(loc)&&loc.length===2&&loc.every(n=>Number.isSafeInteger(n)&&n>0))&&new Set(t.locations.map(x=>JSON.stringify(x))).size===t.locations.length,'STR exact leaf locations differ')
   allNames.push(...t.names)
 }
 need(allNames.length===244&&new Set(allNames).size===244,'STR exact unique leaf inventory differs')
 need(pkg.check==='npm test && npm run docs:build'&&pkg['test:rh-c1']==='node --import tsx --test compiler/reference-house/*.test.ts'&&['precheck','postcheck','pretest','posttest','pretest:rh-c1','posttest:rh-c1','pretest:str','posttest:str'].every(k=>!Object.hasOwn(pkg,k)),'Original npm check/test lifecycle changed')
 const aliases=pkg.test.split(' && ').map(x=>{need(/^npm run [A-Za-z0-9:_-]+$/.test(x),'Unsupported npm alias');return x.slice(8)})
 need(aliases.length===51&&new Set(aliases).size===51&&aliases.every(x=>typeof pkg[x]==='string'&&pkg[x].length>0)&&aliases.includes('test:rh-c1')&&aliases.includes('test:str'),'Canonical source alias inventory differs')
 const expectedCore=aliases.filter(x=>x!=='test:rh-c1'&&x!=='test:str').concat('docs:build').map(x=>['npm','run',x])
 const expectedA=expectedCore.filter(x=>x[2]==='test:repo'),expectedB=expectedCore.filter(x=>['test:rwt','test:oas','test:had','test:mat'].includes(x[2]))
 const expectedC=expectedCore.filter(x=>!expectedA.some(y=>eq(x,y))&&!expectedB.some(y=>eq(x,y)))
 need(eq([expectedA.length,expectedB.length,expectedC.length,expectedCore.length],[1,4,45,50])&&eq(expectedC.at(-1),['npm','run','docs:build']),'Core exact command inventory differs')
 const strIds=Array.from({length:53},(_,i)=>i+1),range=[[1,2],[3,43],[44,44],[45,49],[50,53]]
 need(Array.isArray(str.commands)&&eq(str.commands.map(x=>x.id),strIds)&&str.commands.every(x=>keys(x,['id','argv'])&&Array.isArray(x.argv)&&x.argv.every(v=>typeof v==='string'&&v.length>0&&!/[\0\r\n]/.test(v)))&&new Set(str.commands.map(x=>JSON.stringify(x.argv))).size===53&&str.commands.map(x=>x.argv.join(' ')).join(' && ')===pkg['test:str']&&
 eq(str.groups,STR.slice(0,5).map((id,i)=>({id,ids:strIds.slice(range[i][0]-1,range[i][1])})))&&eq(str.commands[1].argv,['node','--test','project/str/studies/*.test.mjs']),'STR exact command/range coverage differs')
 const weighted=partition(review)
 need(eq(weighted.map(x=>x.files.length),[58,69,65,64])&&eq(weighted.flatMap(x=>x.files).sort(cmp),rh.map(r=>r[0]))&&eq(weighted.map(x=>x.modelMs),[1281182,1272549,1270979,1198772]),'Exact weighted RH partition differs')
 return {core:[expectedA,expectedB,expectedC,expectedCore],str,strIds,weighted,rhFiles:rh.map(r=>r[0])}
}
function buildCombinedPlan(basis,basisBytes,basisSHA,approvalBytes,approvedSHA,addedBytes,run,raw){
 const {executed,executionBasisSHA,approvalSHA}=verifyBasis(basis,basisBytes,basisSHA,approvalBytes,approvedSHA,addedBytes)
 need(keys(run,['repository','runId','attempt','workflowSha'])&&run.repository==='adamnoden/architecture'&&id(run.runId)&&id(run.attempt)&&run.workflowSha===executed.commit,'Wrong independently observed run context')
 const p=packetSources(raw)
 need(addedBytes.get('scripts/ci-shadow/q1-combined/str/str-manifest.json').equals(raw.strManifest)&&addedBytes.get('scripts/ci-shadow/q1-combined/rh/weighted-rh-q1-reviewed.json').equals(raw.rhReview),'Selected W reviewed manifest bytes differ from separately pinned original review')
 const make=(id,role,format,commands,files=[])=>({id,role,format,jobName:'Combined Q1 / '+id,artifactName:'combined-q1-'+run.runId+'-'+run.attempt+'-'+id,commands,files})
 const roles=[
  ...CORE.map((id,i)=>make(id,id==='core-oracle'?'core-direct-oracle':'core-candidate','core-receipt-json',p.core[i])),
  ...STR.map(id=>make(id,id==='str-oracle'?'str-direct-oracle':'str-candidate','str-raw-command-zip',(id==='str-oracle'?p.strIds:p.str.groups.find(x=>x.id===id).ids).map(n=>p.str.commands[n-1].argv),['str-1','str-oracle'].includes(id)?p.str.tests.map(x=>x.file):[])),
  ...p.weighted.map(l=>make(l.id,'rh-candidate','rh-q1-receipt-json',[['node','--import','tsx','--test',...l.files]],l.files)),
  make('rh-oracle','rh-direct-oracle','rh-q1-receipt-json',[['node','--import','tsx','--test',...p.rhFiles]],p.rhFiles),
  make('monolith','ordinary-full-oracle','ordinary-full-raw-zip',[['npm','run','check']])
 ]
 need(eq(roles.map(x=>x.id),ALL)&&roles.length===16&&roles.filter(x=>x.role==='ordinary-full-oracle').length===1&&eq(roles.at(-1).commands,[['npm','run','check']]),'Role matrix duplicate/missing ordinary oracle')
 return {schema:'combined-q1-role-plan/2',authority:'shadow-only',promotionAllowed:false,subject:{reviewed,executed,executionBasisSHA,approvalSHA},run,roles,qualification:'HELD_PENDING_REAL_PROVIDER_SOURCE_NATIVE_EFFECTS_AND_ORACLE'}
}
function verifyRoleBindings(basis,basisBytes,basisSHA,approvalBytes,approvedSHA,addedBytes,runContext,raw,presentedPlan,provider){
 const plan=buildCombinedPlan(basis,basisBytes,basisSHA,approvalBytes,approvedSHA,addedBytes,runContext,raw)
 need(eq(presentedPlan,plan)&&eq(plan.roles.map(x=>x.id),ALL),'Presented role plan differs from exact independently rebuilt plan')
 const {run,roles,subject}=plan
 need(keys(provider,['run','jobs','artifacts','needs','payloads']),'Incomplete independent metadata')
 const pr=provider.run
 need(keys(pr,['repository','runId','attempt','headSha','workflowPath'])&&eq(pr,{repository:run.repository,runId:run.runId,attempt:run.attempt,headSha:subject.executed.commit,workflowPath}),'Provider run/attempt/workflow/head differs')
 need(Array.isArray(provider.jobs)&&provider.jobs.length===ALL.length&&new Set(provider.jobs.map(x=>x.jobId)).size===roles.length&&new Set(provider.jobs.map(x=>x.name)).size===ALL.length,'Missing/duplicate provider job')
 need(Array.isArray(provider.artifacts)&&provider.artifacts.length===roles.length&&new Set(provider.artifacts.map(x=>x.artifactId)).size===roles.length&&new Set(provider.artifacts.map(x=>x.name)).size===ALL.length,'Missing/duplicate provider artifact')
 need(keys(provider.needs,ALL)&&Array.isArray(provider.payloads)&&provider.payloads.length===roles.length&&new Set(provider.payloads.map(x=>x.lane)).size===ALL.length,'Missing/duplicate payload/needs role')
 const find=(xs,p)=>{const q=xs.filter(p);need(q.length===1,'Wrong authenticated role/member');return q[0]}
 const bindings=[]
 for(const role of roles){
   const j=find(provider.jobs,x=>x.name===role.jobName),a=find(provider.artifacts,x=>x.name===role.artifactName),n=provider.needs[role.id],p=find(provider.payloads,x=>x.lane===role.id)
   need(id(j.jobId)&&j.runId===run.runId&&j.attempt===run.attempt&&j.headSha===pr.headSha&&j.conclusion==='success'&&j.executeSuccess===true&&j.uploadSuccess===true,'Provider job identity/status differs: '+role.id)
   need(id(a.artifactId)&&a.runId===run.runId&&a.attempt===run.attempt&&a.headSha===pr.headSha&&a.expired===false&&sha(a.sha256)&&a.jobId===j.jobId,'Provider archive identity differs: '+role.id)
   need(keys(n,['result','artifactId','sha256'])&&n.result==='success'&&n.artifactId===a.artifactId&&n.sha256===a.sha256,'Independent uploader outputs differ: '+role.id)
   need(keys(p,['lane','format','artifactId','sha256','runId','attempt','headSha','reviewedCommit','executedTree','executionBasisSHA','approvalSHA'])&&p.format===role.format&&
     p.artifactId===a.artifactId&&p.sha256===a.sha256&&p.runId===run.runId&&p.attempt===run.attempt&&p.headSha===pr.headSha&&
     p.reviewedCommit===subject.reviewed.commit&&p.executedTree===subject.executed.tree&&p.executionBasisSHA===subject.executionBasisSHA&&p.approvalSHA===subject.approvalSHA,'Archive role/source mismatch: '+role.id)
   bindings.push({lane:role.id,role:role.role,artifactId:a.artifactId,sha256:a.sha256})
 }
 return {bindings,authority:'shadow-only',promotionAllowed:false,qualification:'TRANSPORT_SHAPE_ONLY_NOT_ACTUAL_PROVIDER_AUTHENTICATION'}
}

export {verifyBasis,buildCombinedPlan,verifyRoleBindings,mandatory}
