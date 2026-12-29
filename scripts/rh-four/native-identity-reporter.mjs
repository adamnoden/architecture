// Private additive V2 prototype for Node v24.24.0. No runner/admission changes.
import {relative,resolve,sep} from 'node:path'
const integer=n=>Number.isSafeInteger(n)&&n>=0
const positive=n=>integer(n)&&n>0
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const keys=(v,k)=>object(v)&&Object.keys(v).length===k.length&&k.every(n=>Object.hasOwn(v,n))
const str=v=>typeof v==='string'&&v.length>0
const pathOk=p=>str(p)&&!p.startsWith('/')&&!p.includes('\\')&&!/[\0\r\n]/.test(p)&&p.split('/').every(x=>x&&x!=='.'&&x!=='..')
const local=(root,f)=>{need(str(f),'missing native file');const p=relative(root,resolve(root,f)).split(sep).join('/');need(pathOk(p),'native file outside root');return p}
const countKeys=['tests','passed','failed','cancelled','skipped','todo','topLevel','suites']
const fields=['entry','definition','id','parent','name','line','column','nesting','tags']
const counters=c=>{need(keys(c,countKeys)&&countKeys.every(k=>integer(c[k])),'bad native summary counters');return Object.fromEntries(countKeys.map(k=>[k,c[k]]))}
const sums=xs=>Object.fromEntries(countKeys.map(k=>[k,xs.reduce((n,x)=>n+x[k],0)]))
const noCounts=()=>Object.fromEntries(countKeys.map(k=>[k,0]))
const isMarker=v=>v===null||v===true||str(v)
const typeOk=v=>v==='test'||v==='suite'
const finite=v=>Number.isFinite(v)&&v>=0
function identity(d,root){
  const entry=d.entryFile===undefined?null:local(root,d.entryFile)
  const definition=local(root,d.file)
  // v24.24.0 root events use parentId=0; documented undefined allowed.
  const parent=d.parentId===undefined||d.parentId===0?null:d.parentId
  need(positive(d.testId)&&(parent===null||positive(parent))&&str(d.name)&&positive(d.line)&&positive(d.column)&&integer(d.nesting)&&Array.isArray(d.tags)&&d.tags.every(str),'bad native identity')
  // File-wrapper name is an absolute path in Node's stream; normalize only
  // when independently confirmed equal to the reported wrapper file.
  if(entry===null)need(d.nesting===0&&parent===null&&local(root,d.name)===definition,'foreign file wrapper')
  return {entry,definition,id:d.testId,parent,name:entry===null?definition:d.name,line:d.line,column:d.column,nesting:d.nesting,tags:d.tags}
}
export function projectNative(event,root=process.cwd()){
  need(object(event)&&str(event.type)&&object(event.data),'bad native event')
  const {type,data:d}=event
  if(type==='test:interrupted'||type.startsWith('test:watch:'))return {kind:'interrupted'}
  if(type==='test:summary'){
    const file=d.file===undefined?null:local(root,d.file)
    const entry=d.entryFile===undefined?null:local(root,d.entryFile)
    need(entry===file&&typeof d.success==='boolean'&&finite(d.duration_ms),'bad file summary')
    return {kind:'summary',file,success:d.success,counts:counters(d.counts)}
  }
  if(!['test:enqueue','test:start','test:complete','test:pass','test:fail'].includes(type))return null
  const common=identity(d,root),kind=type.slice(5)
  const locationKeys=['entryFile','file','line','column','name','nesting','parentId','testId','tags']
  const allowed=kind==='enqueue'?[...locationKeys,'type']:kind==='start'?locationKeys:[...locationKeys,'testNumber','details','classname','skip','todo']
  need(d.expectFailure===undefined&&Object.keys(d).every(k=>allowed.includes(k)),'unsupported native execution directive or event field')
  if(kind==='enqueue'){need(typeOk(d.type),'bad queued test type');return {kind,...common,type:d.type}}
  if(kind==='start')return {kind,...common}
  const detailFields=['type','duration_ms','error','classname',...(kind==='complete'?['passed']:[])]
  need(object(d.details)&&Object.keys(d.details).every(k=>detailFields.includes(k))&&typeOk(d.details.type)&&positive(d.testNumber)&&d.details.attempt===undefined&&d.details.passed_on_attempt===undefined,'unsupported terminal detail/rerun')
  const passed=kind==='complete'?d.details.passed:kind==='pass'
  const skip=d.skip===undefined||d.skip===false?null:d.skip
  const todo=d.todo===undefined||d.todo===false?null:d.todo
  need(typeof passed==='boolean'&&isMarker(skip)&&isMarker(todo)&&!(skip!==null&&todo!==null),'bad native outcome')
  const error=d.details.error
  need(passed?error===undefined:object(error),'native terminal error missing')
  // Preserve failure classification, not exception text or stack paths.
  const failure=passed?null:{code:error.code??null,type:error.failureType??null}
  if(failure)need((failure.code===null||str(failure.code))&&(failure.type===null||str(failure.type)),'bad failure metadata')
  return {kind,...common,type:d.details.type,ordinal:d.testNumber,passed,skip,todo,failure}
}
export default async function* reporter(events){
  for await(const event of events){const row=projectNative(event);if(row!==null)yield JSON.stringify(row)+'\n'}
}
function checkedIdentity(e){
  need((e.entry===null||pathOk(e.entry))&&pathOk(e.definition)&&positive(e.id)&&(e.parent===null||positive(e.parent))&&str(e.name)&&positive(e.line)&&positive(e.column)&&integer(e.nesting)&&Array.isArray(e.tags)&&e.tags.every(str),'invalid projected identity')
  if(e.entry===null)need(e.parent===null&&e.nesting===0&&e.name===e.definition,'invalid wrapper identity')
  return Object.fromEntries(fields.map(k=>[k,e[k]]))
}
const terminalFields=['type','ordinal','passed','skip','todo','failure']
function checkedTerminal(e){
  need(typeOk(e.type)&&positive(e.ordinal)&&typeof e.passed==='boolean'&&isMarker(e.skip)&&isMarker(e.todo)&&!(e.skip!==null&&e.todo!==null),'invalid projected outcome')
  need(e.passed?e.failure===null:keys(e.failure,['code','type'])&&(e.failure.code===null||str(e.failure.code))&&(e.failure.type===null||str(e.failure.type)),'invalid failure')
  need(e.kind==='complete'||e.passed===(e.kind==='pass'),'terminal event contradiction')
  return Object.fromEntries(terminalFields.map(k=>[k,e[k]]))
}
const outcome=t=>Object.fromEntries(terminalFields.filter(k=>k!=='ordinal').map(k=>[k,t[k]]))
const cmp=(a,b)=>a<b?-1:a>b?1:0
const sortTree=a=>a.sort((x,y)=>cmp(JSON.stringify(x),JSON.stringify(y)))
// Independent expected files come from current glob inventory, NOT this report.
// exitCode/signal come from the independently owned process supervisor.
// This returns diagnostic identity only, never actual origin or admission.
export function summarizeIdentity(expectedFiles,events,exitCode,signal,expectedDefinitions){
  need(exitCode===0&&signal===null,'process failed, cancelled or no exit witness')
  need(Array.isArray(expectedFiles)&&expectedFiles.length>0&&expectedFiles.every(pathOk)&&eq(expectedFiles,[...new Set(expectedFiles)].sort(cmp)),'bad independently expected inventory')
  need(Array.isArray(expectedDefinitions)&&expectedDefinitions.length>0&&expectedDefinitions.every(pathOk)&&eq(expectedDefinitions,[...new Set(expectedDefinitions)].sort(cmp))&&expectedFiles.every(f=>expectedDefinitions.includes(f)),'missing independent definition inventory')
  const definitions=new Set(expectedDefinitions)
  need(Array.isArray(events)&&events.length>0&&events.length<=100000,'missing/oversized diagnostic report')
  const states=new Map(expectedFiles.map(f=>[f,{nodes:new Map(),wrapper:null,summary:null,stack:[],terminalOrdinals:new Map()}]))
  const wrapperIds=new Set(),wrapperOrdinals=new Set()
  let globalTopOrdinal=0,cumulative=null
  for(const e of events){
    need(object(e)&&cumulative===null,'event after final summary')
    if(e.kind==='interrupted')throw Error('native interruption/watch')
    if(e.kind==='summary'){
      need(keys(e,['kind','file','success','counts'])&&e.success===true,'missing/failed summary')
      const c=counters(e.counts)
      need(c.failed===0&&c.cancelled===0,'failed or cancelled native summary')
      if(e.file===null){cumulative=c;continue}
      const s=states.get(e.file);need(s&&!s.summary&&s.stack.length===0,'duplicate, foreign or unfinished file summary');s.summary=c;continue
    }
    const terminal=['complete','pass','fail'].includes(e.kind)
    need(['enqueue','start','complete','pass','fail'].includes(e.kind)&&keys(e,['kind',...fields,...(terminal?terminalFields:e.kind==='enqueue'?['type']:[])]),'invalid native event schema')
    const ident=checkedIdentity(e),value=terminal?checkedTerminal(e):null
    need(definitions.has(ident.definition),'unreviewed definition file')
    const s=states.get(e.entry===null?e.definition:e.entry);need(s,'foreign entry')
    let node
    if(e.entry===null){
      // A zero-test or premature process exit can be presented as a passing
      // synthetic file test by Node. Never count it as a real source test.
      need(e.kind==='enqueue'||e.kind==='complete','synthetic wrapper result/start')
      if(!s.wrapper){need(!wrapperIds.has(e.id),'duplicate file wrapper id');wrapperIds.add(e.id);s.wrapper={ident}}node=s.wrapper
    }else{
      need(!s.summary,'native event after file summary')
      if(!s.nodes.has(e.id))s.nodes.set(e.id,{ident});node=s.nodes.get(e.id)
      need(s.wrapper?.enqueue,'test without file wrapper')
    }
    need(eq(node.ident,ident),'native identity changed for same id')
    if(e.kind==='enqueue'){
      need(!node.enqueue&&typeOk(e.type),'duplicate/invalid enqueue');node.enqueue=e.type
    }else if(e.kind==='start'){
      need(node.enqueue&&!node.start&&!node.terminal,'duplicate/unbound start')
      // Buffered reporting has a declaration-ordered parent stack per file.
      // Immediate complete events may precede ANY buffered start, so do not
      // use their ordering to reconstruct the stack.
      need((s.stack.at(-1)??null)===ident.parent,'buffered child start outside parent')
      s.stack.push(ident.id);node.start=true
    }else if(e.kind==='complete'){
      need(node.enqueue&&!node.complete&&!node.terminal&&node.enqueue===value.type,'duplicate, unbound or late completion');node.complete=value
      if(e.entry===null){
        need(value.type==='test'&&value.passed&&value.skip===null&&value.todo===null&&!wrapperOrdinals.has(value.ordinal),'file lifecycle failure')
        wrapperOrdinals.add(value.ordinal)
      }
    }else{
      need(node.enqueue&&node.start&&node.complete&&!node.terminal&&node.enqueue===value.type,'duplicate/unbound terminal or missing earlier completion')
      need(s.stack.at(-1)===ident.id,'buffered terminal outside open test or before descendant')
      const next=(s.terminalOrdinals.get(ident.parent)??0)+1
      need(node.complete.ordinal===next,'local completion ordinal does not match buffered sibling order')
      // Root buffered ordinals are cumulative across the full native run;
      // child buffered ordinals remain local to the parent. Neither crosses
      // the run boundary in semantic parity.
      if(ident.parent===null)need(value.ordinal===++globalTopOrdinal,'global buffered root ordinal mismatch')
      else need(value.ordinal===next,'local buffered child ordinal mismatch')
      s.terminalOrdinals.set(ident.parent,next);s.stack.pop();node.terminal=value
    }
  }
  need(cumulative!==null&&globalTopOrdinal===cumulative.topLevel,'missing cumulative summary or root ordinal mismatch')
  need(wrapperOrdinals.size===states.size&&[...wrapperOrdinals].sort((a,b)=>a-b).every((x,i)=>x===i+1),'noncanonical wrapper ordinals')
  const perFile=[]
  for(const [file,s] of states){
    need(s.wrapper?.enqueue==='test'&&s.wrapper.complete?.passed===true&&s.summary&&s.nodes.size>0&&s.stack.length===0,'missing native file lifecycle '+file)
    const counts=noCounts(),roots=[],children=new Map([...s.nodes.keys()].map(id=>[id,[]]))
    for(const [id,n] of s.nodes){
      const {ident:i,terminal:t}=n
      need(n.start&&n.complete&&t&&eq(outcome(n.complete),outcome(t)),'missing or contradictory native lifecycle')
      const {parent,nesting}=i
      if(parent===null){need(nesting===0,'root nesting mismatch');roots.push(id);counts.topLevel++}
      else {const p=s.nodes.get(parent);need(p&&p.ident.nesting+1===nesting,'missing or invalid ancestor');children.get(parent).push(id)}
      // Only the actual reviewed ordinary TODO test-code failure is admissible.
      // A marker cannot suppress cancellation, abort, timeout or unknown failure.
      need(t.passed||(t.todo!==null&&t.failure?.code==='ERR_TEST_FAILURE'&&t.failure.type==='testCodeFailure'),'unmarked, cancelled or unreviewed TODO failure')
      need(t.skip===null||t.passed,'failed skipped test')
      if(t.type==='suite')counts.suites++
      else {counts.tests++;counts[t.skip!==null?'skipped':t.todo!==null?'todo':t.passed?'passed':'failed']++}
    }
    need(eq(counts,s.summary),'native identities do not reconcile file counters')
    // Canonical recursive subtree multiset preserves duplicate identical
    // parents and which descendants belong to each; a flat ancestor-name
    // key alone cannot detect redistributing children between twins.
    const visit=id=>{
      const n=s.nodes.get(id),i=n.ident,t=n.terminal
      // Node's buffered top-level testNumber is global across files, while
      // the complete event uses local ordinals. Neither is semantic identity.
      return {definition:i.definition,name:i.name,line:i.line,column:i.column,tags:i.tags,type:t.type,passed:t.passed,skip:t.skip,todo:t.todo,failure:t.failure,children:sortTree(children.get(id).map(visit))}
    }
    perFile.push({file,counts,tree:sortTree(roots.map(visit))})
  }
  need(eq(sums(perFile.map(f=>f.counts)),cumulative)&&cumulative.passed>0,'native cumulative counts differ or no real passing tests')
  return {schema:'rh-native-identity-diagnostic/2',authority:'diagnostic-only',perFile,summary:cumulative}
}
function identityParity(monolith,shards){
  need(monolith?.schema==='rh-native-identity-diagnostic/2'&&monolith.authority==='diagnostic-only'&&Array.isArray(shards)&&shards.length>0&&shards.every(r=>r?.schema===monolith.schema&&r.authority===monolith.authority),'invalid identity reports')
  const rows=shards.flatMap(r=>r.perFile).sort((a,b)=>cmp(a.file,b.file))
  need(new Set(rows.map(r=>r.file)).size===rows.length&&eq(monolith.perFile,rows)&&eq(monolith.summary,sums(shards.map(r=>r.summary))),'identity/multiplicity/ancestry/outcome parity mismatch')
  return true
}

// Only this raw-event entry point should be used at the eventual observer.
// The subject, file sets, allowed definitions and process receipts need
// independent provider/source/runtime authentication outside the reporter.
export function verifyIdentityParity(expected,oracle,shards){
  need(keys(expected,['oracleFiles','definitions','ordinarySummary','roles'])&&Array.isArray(expected.roles)&&expected.roles.length>0,'missing independent role contract')
  need(expected.roles.every(r=>keys(r,['id','files'])&&str(r.id)&&Array.isArray(r.files)&&r.files.length>0)&&new Set(expected.roles.map(r=>r.id)).size===expected.roles.length,'bad roles')
  const all=expected.roles.flatMap(r=>r.files).sort(cmp)
  need(eq(expected.oracleFiles,all)&&new Set(all).size===all.length,'duplicate or missing role inventory')
  need(Array.isArray(shards)&&shards.length===expected.roles.length&&shards.every((r,i)=>r?.id===expected.roles[i].id),'missing/foreign role receipt')
  const read=(files,r)=>{
    need(keys(r,['id','events','exitCode','signal','timedOut'])&&r.timedOut===false,'missing process receipt or timeout')
    return summarizeIdentity(files,r.events,r.exitCode,r.signal,expected.definitions)
  }
  need(oracle?.id==='oracle'&&!expected.roles.some(r=>r.id==='oracle'),'foreign oracle role')
  const whole=read(expected.oracleFiles,oracle)
  // Must be supplied from the independently authenticated exact ordinary
  // native corpus, NOT this oracle or the shard evidence being compared.
  const ordinary=counters(expected.ordinarySummary)
  need(eq(whole.summary,ordinary),'native oracle differs from independently expected ordinary summary')
  const split=expected.roles.map((r,i)=>read(r.files,shards[i]))
  identityParity(whole,split)
  return {authority:'diagnostic-only',summary:whole.summary,files:whole.perFile.length}
}
