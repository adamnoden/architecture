// Place at project/control/dev-feedback.test.ts after ordinary integration review.
// All Git writes are isolated temporary fixtures, never the owning checkout.
import {test, type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,readFileSync,unlinkSync,lstatSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
// @ts-expect-error standalone JavaScript module is intentionally not part of TS emit
import {observeGitIdentity,sameObservation,compareObservation,plan,explicitTest,parseTap,parseStrictFlatTap,nulRecords,executeFeedback,childRun} from '../../scripts/dev-feedback.mjs'
const healthy={changes:[],errs:[],filesHashed:287}
function fixture(t: TestContext){
 const root=mkdtempSync(join(tmpdir(),'ovid-dev-feedback-test-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const env={...process.env};for(const k of ['NODE_PATH','NODE_OPTIONS','GIT_INDEX_FILE','GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_NAMESPACE','GIT_CONFIG','GIT_CONFIG_COUNT','GIT_CONFIG_PARAMETERS','GIT_PREFIX'])delete env[k]
 const git=(...args: string[])=>execFileSync('git',args,{cwd:root,env,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()
 const write=(s: string)=>writeFileSync(join(root,'one.ts'),s)
 git('init','--quiet');git('config','user.name','Local fixture');git('config','user.email','local-fixture@example.invalid');git('config','commit.gpgsign','false');git('config','core.filemode','true');write('A\n');git('add','one.ts');git('commit','--quiet','-m','A')
 const first=git('rev-parse','HEAD')
 return {root,env,git,write,first,observe:(baseArg='HEAD')=>observeGitIdentity({cwd:root,baseArg,env})}
}
test('working bytes and union stable while staged content changes: raw stage and role digest detect drift',t=>{
 const f=fixture(t);f.write('B\n');f.git('add','one.ts');f.write('C\n')
 const a=f.observe();assert.ok(sameObservation(a,f.observe()))
 const d=execFileSync('git',['hash-object','-w','--stdin'],{cwd:f.root,env:f.env,input:'D\n',encoding:'utf8'}).trim()
 f.git('update-index','--cacheinfo','100644,'+d+',one.ts')
 const b=f.observe();assert.deepEqual(a.paths,b.paths);assert.deepEqual(a.roleSets,b.roleSets)
 assert.equal(readFileSync(join(f.root,'one.ts'),'utf8'),'C\n')
 assert.ok(!sameObservation(a,b));assert.ok(compareObservation(a,b).includes('indexStageDigest'));assert.ok(compareObservation(a,b).includes('roleRaw'))
})
test('staged mode change and role redistribution cannot hide behind union',t=>{
 const f=fixture(t);f.write('B\n');f.git('add','one.ts')
 const a=f.observe();f.git('update-index','--chmod=+x','one.ts');const b=f.observe()
 assert.deepEqual(a.paths,b.paths);assert.ok(compareObservation(a,b).includes('indexStageDigest'))
 f.git('update-index','--chmod=-x','one.ts');const c=f.observe();f.git('reset','--quiet','HEAD','--','one.ts');const d=f.observe()
 assert.deepEqual(c.paths,d.paths);assert.notDeepEqual(c.roleSets,d.roleSets);assert.ok(!sameObservation(c,d))
})
test('base ref moves between siblings with same HEAD and merge-base',t=>{
 const f=fixture(t);f.git('branch','base',f.first);f.git('checkout','--quiet','base');f.write('B1\n');f.git('commit','--quiet','-am','B1')
 f.git('checkout','--quiet','-b','other',f.first);f.write('B2\n');f.git('commit','--quiet','-am','B2');const b2=f.git('rev-parse','HEAD')
 f.git('checkout','--quiet','-b','work',f.first);f.write('H\n');f.git('commit','--quiet','-am','H')
 const a=f.observe('base');f.git('update-ref','refs/heads/base',b2);const b=f.observe('base')
 assert.equal(a.sha,b.sha);assert.equal(a.mb,b.mb);assert.deepEqual(a.paths,b.paths);assert.ok(compareObservation(a,b).includes('base'))
})
test('hidden index flags, alternate Git override and invalid UTF8 path fail closed',t=>{
 const f=fixture(t)
 assert.throws(()=>observeGitIdentity({cwd:f.root,env:{...f.env,GIT_INDEX_FILE:join(f.root,'other-index')}}),/override/)
 f.git('update-index','--assume-unchanged','one.ts');assert.throws(()=>f.observe(),/Hidden/);f.git('update-index','--no-assume-unchanged','one.ts')
 if(process.platform!=='win32'){
  const p=Buffer.concat([Buffer.from(f.root+'/'),Buffer.from([0xff])]);writeFileSync(p,'invalid')
  try{assert.throws(()=>f.observe())}finally{unlinkSync(p)}
 }
 assert.throws(()=>nulRecords(Buffer.from([0xff,0])))
})
test('four V2 coverage failures are refused and explicit same-file preserves all mandatory names',()=>{
 const id='compiler/core/identity.test.ts',floor='compiler/reference-house/current-design-floor-section.test.ts'
 for(const path of ['project/ccr/studies/working-house-comparison.json',floor,'scripts/dev-feedback.mjs']){
  const p=plan([id,path],healthy);assert.equal(p.blocked,true);assert.deepEqual(p.unknown,[]);assert.ok(p.knownUncovered.some((o: {path:string})=>o.path===path))
 }
 const e=explicitTest(id,{test:'node --import tsx --test compiler/core/*.test.ts'}),p=plan([id],healthy,'quick',[e])
 assert.equal(p.selected[0].id,'identity');assert.equal(p.selected[0].minPass,4);assert.equal(p.selected[0].expectedNames.length,4)
 assert.equal(parseTap('ok 1 - unrelated passing leaf\n# tests 1\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n',4,id,p.selected[0].expectedNames),false)
})
const id='compiler/core/identity.test.ts'
const p=plan([id],healthy)
function tap(){return p.selected[0].expectedNames.map((name:string,i:number)=>'ok '+(i+1)+' - '+name).join('\n')+'\n# tests 4\n# pass 4\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n'}
const fake={root:'/fixture',fingerprint:{[id]:{blob:'test',mode:420}},runtime:{mode:'quick',tsx:{state:'OBSERVED_NOT_AUTHENTICATED'}},indexStageDigest:'A'}
test('dry known plan is always nonpositive and skips children',async()=>{
 let children=0
 const result=await executeFeedback({initial:fake,p,dry:true,observe:()=>fake,run:()=>{children++;throw Error('must not run')}})
 assert.equal(result.exit,2);assert.equal(children,0);assert.equal(result.roles[0].positive,false)
})
test('child pass remains pending until after and final endpoint checks; drift invalidates',async()=>{
 let reads=0,pending: Array<{evidence:string}>=[]
 const result=await executeFeedback({initial:fake,p,observe:()=>++reads===1?fake:{...fake,indexStageDigest:'B'},
  run:()=>({status:0,stdout:tap(),stderr:''}),onPending:(r:{evidence:string})=>pending.push(r)})
 assert.equal(pending.length,1);assert.equal(pending[0].evidence,'SUBPROCESS_PASSED_PENDING_OBSERVATION');assert.equal(Object.hasOwn(pending[0],'positive'),false)
 assert.equal(result.exit,2);assert.equal(result.roles[0].evidence,'INVALIDATED_SOURCE_ENDPOINT_DRIFT')
 const failure=await executeFeedback({initial:fake,p,observe:()=>fake,run:()=>({status:1,stdout:tap(),stderr:''})})
 assert.equal(failure.exit,1);assert.equal(failure.roles[0].positive,false)
})
test('real transient edit-and-restore can match endpoints; local result never claims immutable source',async t=>{
 const f=fixture(t), file=join(f.root,'one.ts')
 const observe=()=>({...f.observe(),fingerprint:{[id]:{blob:createHash('sha256').update(readFileSync(file)).digest('hex'),mode:lstatSync(file).mode&0o7777}},runtime:fake.runtime})
 const initial=observe()
 let intermediate: string|undefined
 const result=await executeFeedback({initial,p,observe,run:()=>{f.write('temporary B\n');intermediate=readFileSync(file,'utf8');f.write('A\n');return{status:0,stdout:tap(),stderr:''}}})
 assert.equal(intermediate,'temporary B\n');assert.equal(result.exit,0);assert.equal(result.roles[0].evidence,'OBSERVED_UNCHANGED_LOCAL_ONLY')
 assert.equal(result.immutableSource,false);assert.equal(result.completeReadEffectClosure,false);assert.equal(result.observedEndpointIdentityOnly,true)
})


test('bounded cleanup kills same-group SIGTERM-resistant descendants after leader timeout and clean close',async t=>{
 if(process.platform==='win32'){t.skip('POSIX process groups required');return}
 const root=mkdtempSync(join(tmpdir(),'ovid-dev-feedback-process-'))
 const groups:number[]=[]
 const alive=(pid:number)=>{
  try{process.kill(pid,0)}catch(e){if((e as NodeJS.ErrnoException).code==='ESRCH')return false;throw e}
  if(process.platform==='linux'){
   try{const stat=readFileSync('/proc/'+pid+'/stat','utf8');return !['Z','X'].includes(stat.slice(stat.lastIndexOf(')')+2).split(' ')[0])}
   catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return false;throw e}
  }
  return true
 }
 t.after(()=>{for(const pgid of groups){try{process.kill(-pgid,'SIGKILL')}catch(e){if((e as NodeJS.ErrnoException).code!=='ESRCH')throw e}}rmSync(root,{recursive:true,force:true})})
 const child="const fs=require('node:fs');process.on('SIGTERM',()=>{});fs.writeFileSync(process.argv[1],JSON.stringify({pid:process.pid,parent:Number(process.argv[2])}));setInterval(()=>{},1000)"
 const leader="const cp=require('node:child_process'),fs=require('node:fs');const child=cp.spawn(process.execPath,['-e',process.argv[1],process.argv[2],String(process.pid)],{stdio:'ignore'});child.unref();const timer=setInterval(()=>{if(fs.existsSync(process.argv[2])&&process.argv[3]==='clean'){clearInterval(timer);process.exit(0)}},10)"
 for(const mode of ['timeout','clean']){
  const marker=join(root,mode+'.json')
  const result=await childRun(['-e',leader,child,marker,mode],{cwd:root,env:process.env,budgetMs:1200})
  const {pid,parent}=JSON.parse(readFileSync(marker,'utf8')) as {pid:number,parent:number};groups.push(parent)
  assert.ok(pid>0&&parent>0&&pid!==parent)
  assert.match(result.error,mode==='timeout'?/LOCAL_BUDGET_EXPIRED/:/LOCAL_PROCESS_GROUP_REMAINED_AFTER_CLOSE/)
  if(mode==='clean')assert.equal(result.status,0)
  assert.equal(alive(pid),false,'SIGTERM-resistant descendant must not remain alive after '+mode)
 }
})

test('TAP impossible and unsafe count summaries remain nonpositive',()=>{
 const sample=(tests:string,skipped:string)=>'ok 1 - required leaf\n# tests '+tests+'\n# pass 1\n# fail 0\n# cancelled 0\n# skipped '+skipped+'\n# todo 0\n'
 assert.equal(parseTap(sample('1','0'),1,'fixture.test.ts',['required leaf']),true)
 assert.equal(parseTap(sample('99','0'),1,'fixture.test.ts',['required leaf']),false)
 assert.equal(parseTap(sample('1','9'),1,'fixture.test.ts',['required leaf']),false)
 assert.equal(parseTap(sample('9007199254740992','9007199254740991'),1,'fixture.test.ts',['required leaf']),false)
})

test('mixed viewer roles require explicit selection and exact flat leaves, even with no changed paths',t=>{
 const root=mkdtempSync(join(tmpdir(),'ovid-viewer-tap-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const file=join(root,'fixture.test.mjs')
 const env={...process.env}
 delete env.NODE_TEST_CONTEXT
 for(const [suffix,count] of [['plan-viewport',9],['contract',5]] as const){
  const path='project/ade/private-study/mixed-draft-'+suffix+'.test.ts'
  const auto=plan([path],healthy)
  assert.deepEqual(auto.unknown,[path])
  assert.deepEqual(auto.selected,[])
  const p=plan([],healthy,'quick',[explicitTest(path,{})])
  assert.equal(p.blocked,true)
  assert.equal(p.pendingFreshProofs.always.length,8)
  assert.equal(p.knownUncovered[0].reason,'ADVISORY_ONLY__REAL_BROWSER_AND_FULL_PROOF_PENDING')
  const [role]=p.selected
  assert.ok(role.run&&role.explicit&&role.strictFlat)
  const names:string[]=role.expectedNames
  assert.equal(names.length,count)
  // Real Node framing for parser controls only. The two project files run separately.
  const accepts=(titles:string[],body='()=>{}')=>{
   writeFileSync(file,"import test from 'node:test'\n"+titles.map(n=>'test('+JSON.stringify(n)+','+body+')').join('\n'))
   const tap=execFileSync(process.execPath,['--test','--test-reporter=tap',file],{env,encoding:'utf8'})
   return parseStrictFlatTap(tap,names)
  }
  assert.ok(accepts(names))
  assert.equal(accepts(names.slice(1)),false)
  assert.equal(accepts([...names,'extra']),false)
  assert.equal(accepts(['changed',...names.slice(1)]),false)
  assert.equal(accepts(names,"async t=>{await t.test('child',()=>{})}"),false)
  assert.equal(accepts(names,'t=>t.skip()'),false)
 }
})
