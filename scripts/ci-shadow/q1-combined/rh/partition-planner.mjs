const requiredCheck='npm test && npm run docs:build'
const rhCommand='node --import tsx --test compiler/reference-house/*.test.ts'
const pin=/^[a-f0-9]{40}$/
const idNumber=/^[1-9][0-9]*$/
const rhPath=/^compiler\/reference-house\/[A-Za-z0-9_.-]+\.test\.ts$/
const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const own=(v,k)=>Object.hasOwn(v,k)
function requireCondition(ok,msg){if(!ok)throw new Error(msg)}
function exactKeys(v,keys){return isRecord(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k))}
function equal(a,b){return JSON.stringify(a)===JSON.stringify(b)}
function normalizeIdentity(identity){
  const names=['mergeSha','headSha','packageBlob','lockBlob','runId','runAttempt']
  requireCondition(exactKeys(identity,names),'Invalid run identity fields')
  for(const k of names.slice(0,4))requireCondition(typeof identity[k]==='string'&&pin.test(identity[k]),'Invalid Git identity '+k)
  for(const k of names.slice(4))requireCondition(typeof identity[k]==='string'&&idNumber.test(identity[k]),'Invalid run identity '+k)
  return Object.fromEntries(names.map(k=>[k,identity[k]]))
}
function buildPartition(scripts,inventory,identity){
  const binding=normalizeIdentity(identity)
  requireCondition(isRecord(scripts)&&scripts.check===requiredCheck,'Unsupported check script')
  requireCondition(scripts['test:rh-c1']===rhCommand,'Unsupported RH runner or filter')
  // The isolated core expands npm check/test and RH shards invoke node directly.
  // Their implicit npm lifecycle hooks would not run, unlike ordinary check.
  requireCondition(['precheck','postcheck','pretest','posttest','pretest:rh-c1','posttest:rh-c1'].every(n=>!own(scripts,n)),'Unsupported omitted npm lifecycle hook')
  requireCondition(typeof scripts.test==='string','Missing canonical test chain')
  const aliases=scripts.test.split(/\s*&&\s*/).map(raw=>{
    const match=/^npm run ([A-Za-z0-9:_-]+)$/.exec(raw.trim())
    requireCondition(!!match,'Unsupported canonical chain command: '+raw)
    const alias=match[1]
    requireCondition(!['test','check','docs:build'].includes(alias)&&own(scripts,alias)&&typeof scripts[alias]==='string'&&scripts[alias].trim().length>0,'Invalid or missing alias '+alias)
    return alias
  })
  requireCondition(new Set(aliases).size===aliases.length,'Duplicate canonical alias')
  requireCondition(['test:str','test:rh-c1'].every(alias=>aliases.filter(x=>x===alias).length===1),'Missing isolated canonical alias')
  requireCondition(own(scripts,'docs:build')&&typeof scripts['docs:build']==='string'&&scripts['docs:build'].trim().length>0,'Missing docs build')
  requireCondition(Array.isArray(inventory)&&inventory.length>=4,'RH inventory cannot fill four shards')
  requireCondition(inventory.every(f=>typeof f==='string'&&rhPath.test(f)),'Noncanonical RH file path')
  requireCondition(new Set(inventory).size===inventory.length,'Duplicate RH file in inventory')
  const files=[...inventory].sort()
  const core=aliases.filter(alias=>alias!=='test:str'&&alias!=='test:rh-c1').map(alias=>['npm','run',alias])
  core.push(['npm','run','docs:build'])
  const lanes=[{id:'core',commands:core,files:[]},{id:'str',commands:[['npm','run','test:str']],files:[]}]
  for(let i=0;i<4;i++){
    const shard=files.filter((_,j)=>j%4===i)
    requireCondition(shard.length>0,'Empty RH shard')
    lanes.push({id:'rh-'+(i+1),commands:[['node','--import','tsx','--test',...shard]],files:shard})
  }
  const plan={schema:'ci-health-partition-plan/1',identity:binding,canonicalAliases:aliases,inventory:files,lanes}
  validateCoverage(plan)
  return plan
}
function validateCoverage(plan){
  const lanes=plan.lanes
  requireCondition(Array.isArray(lanes)&&equal(lanes.map(x=>x.id),['core','str','rh-1','rh-2','rh-3','rh-4']),'Missing, duplicate or reordered lane')
  requireCondition(Array.isArray(plan.inventory)&&plan.inventory.every(x=>typeof x==='string'&&rhPath.test(x))&&equal(plan.inventory,[...new Set(plan.inventory)].sort()),'Malformed plan inventory')
  requireCondition(new Set(plan.canonicalAliases).size===plan.canonicalAliases.length&&['test:str','test:rh-c1'].every(a=>plan.canonicalAliases.includes(a)),'Malformed canonical alias inventory')
  const core=plan.canonicalAliases.filter(a=>a!=='test:str'&&a!=='test:rh-c1').map(a=>['npm','run',a])
  core.push(['npm','run','docs:build'])
  requireCondition(equal(lanes[0].commands,core)&&equal(lanes[0].files,[])&&equal(lanes[1].commands,[['npm','run','test:str']])&&equal(lanes[1].files,[]),'Changed ordered command coverage')
  const names=[]
  for(const [i,lane] of lanes.slice(2).entries()){
    requireCondition(Array.isArray(lane.files)&&lane.files.length>0,'Empty RH shard')
    const expected=plan.inventory.filter((_,j)=>j%4===i)
    requireCondition(equal(lane.files,expected),'Incorrect deterministic shard inventory')
    requireCondition(equal(lane.commands,[['node','--import','tsx','--test',...expected]]),'Wrong RH runner arguments or filter')
    names.push(...lane.files)
  }
  requireCondition(new Set(names).size===names.length&&equal([...names].sort(),plan.inventory),'Missing or duplicate RH coverage')
  return true
}
function validateReceipts(plan,receipts,jobResults){
  validateCoverage(plan)
  const ids=plan.lanes.map(l=>l.id)
  requireCondition(exactKeys(jobResults,ids)&&ids.every(id=>jobResults[id]==='success'),'Missing, cancelled or failed independent job')
  requireCondition(Array.isArray(receipts)&&receipts.length===ids.length,'Missing or extra receipt')
  requireCondition(new Set(receipts.map(r=>r?.lane)).size===ids.length,'Duplicate receipt lane')
  for(const lane of plan.lanes){
    const receipt=receipts.find(r=>r?.lane===lane.id)
    requireCondition(exactKeys(receipt,['schema','identity','lane','commands','files','exitCode','status','summary']),'Invalid receipt fields')
    requireCondition(receipt.schema==='ci-health-partition-receipt/1'&&equal(normalizeIdentity(receipt.identity),plan.identity),'Receipt identity mismatch')
    requireCondition(receipt.status==='success'&&receipt.exitCode===0,'Receipt failed')
    requireCondition(equal(receipt.commands,lane.commands)&&equal(receipt.files,lane.files),'Receipt command/file coverage mismatch')
    if(lane.id.startsWith('rh-')){
      const n=receipt.summary,ns=['tests','pass','fail','cancelled','skipped','todo']
      requireCondition(exactKeys(n,ns)&&ns.every(k=>Number.isSafeInteger(n[k])&&n[k]>=0),'Malformed RH test summary')
      requireCondition(n.tests>0&&n.tests===n.pass+n.fail+n.cancelled+n.skipped+n.todo&&n.fail===0&&n.cancelled===0&&n.pass>0,'Unsuccessful or incomplete RH test summary')
    }else requireCondition(receipt.summary===null,'Unexpected non-RH summary')
  }
  return true
}

function verifyAggregate(scripts,inventory,identity,proposed,receipts,jobResults){
  const expected=buildPartition(scripts,inventory,identity)
  requireCondition(equal(proposed,expected),'Plan differs from independently recomputed source and inventory')
  return validateReceipts(expected,receipts,jobResults)
}

/** Keep six canonical shadow partitions unchanged. The ordinary serial check
 * and independently instrumented RH oracle are separate comparison workers. */
function buildShadowExecutionPlan(scripts,inventory,identity){
  const base=buildPartition(scripts,inventory,identity)
  return {...base,lanes:[...base.lanes,
    {id:'monolith',commands:[['npm','run','check']],files:[]},
    {id:'rh-oracle',commands:[['node','--import','tsx','--test',...base.inventory]],files:base.inventory} ]}
}
export {buildPartition,validateCoverage,validateReceipts,verifyAggregate,buildShadowExecutionPlan}
