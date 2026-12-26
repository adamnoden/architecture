// Combined Q1 aggregate composition only. Production bootstrap must authenticate
// actual W, approved raw helper bytes and all loaded module copies before import.
// The real source observer is fixed import from the authenticated source-basis loader.
import {createHash} from 'node:crypto'
import {buildCombinedPlan,verifyRoleBindings} from './combined-role-contract.mjs'
import {createAggregateObserver} from './source-basis.mjs'
import {authenticateCombinedProvider} from './provider-auth.mjs'
import {decodeVerifiedCoreArchive,decodeVerifiedRHArchive,decodeVerifiedCombinedArchive} from './archive-decoder.mjs'
import {compareCombinedCore} from '../core/shadow-aggregate.mjs'
import {verifyCombinedRh} from '../rh/combined-rh-adapter.mjs'
import {composeCombinedSTR} from '../str/str-combined-aggregate.mjs'
const coreIds=['core-a','core-b','core-c','core-oracle']
const strIds=['str-1','str-2','str-3','str-4','str-5','str-oracle','monolith']
const rhIds=['rh-1','rh-2','rh-3','rh-4','rh-oracle']
const all=[...coreIds,...strIds.slice(0,6),...rhIds,'monolith']
const monoMembers=['after.site.json','after.snapshot.json','before.site.json','before.snapshot.json','receipt.json','stderr.raw','stdout.raw']
const need=(x,m)=>{if(!x)throw Error(m)}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const digest=b=>createHash('sha256').update(b).digest('hex')
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x))
const only=(m,ids)=>new Map(ids.map(id=>[id,m.get(id)]))
function exactArchiveRoster(plan,bindings,archives){
 need(archives instanceof Map&&eq([...archives.keys()],all)&&eq(bindings.map(x=>x.lane),all),'Missing/foreign raw provider roles')
 for(const [i,b] of bindings.entries()){
  const bytes=archives.get(b.lane)
  need(b.role===plan.roles[i].role&&Buffer.isBuffer(bytes)&&bytes.length>=22&&bytes.subarray(0,4).equals(Buffer.from([0x50,0x4b,0x03,0x04]))&&digest(bytes)===b.sha256,'Invalid independent raw provider ZIP')
 }
}
function snapshot(observed){
 need(keys(observed,['basisArgs','core','rh','strDirect','monolith']),'Missing real aggregate source/runtime observations')
 const a=observed.basisArgs
 need(Array.isArray(a)&&a.length===8&&a[5] instanceof Map,'Incomplete selected source basis')
 const plan=buildCombinedPlan(...a)
 need(eq(plan.roles.map(x=>x.id),all),'Wrong combined role matrix')
 need(keys(observed.core,['scripts','inventory','runtime','runnerTemp'])&&keys(observed.rh,['observed','runtime','runnerTemp'])&&
      keys(observed.strDirect,['runtime','baseline','runnerTemp','nodeExecutable'])&&keys(observed.monolith,['runtime']),'Missing role-specific source/runtime observations')
 // Full byte identities independently recomputed by buildCombinedPlan;
 // snapshot is a detached value, never a reference to the mutable observer DTO.
 const sourceWitness={plan,core:observed.core,rh:observed.rh,strDirect:observed.strDirect,monolith:observed.monolith,
  basisSHA:digest(a[1]),approvalSHA:digest(a[3]),added:[...a[5]].map(([p,b])=>[p,digest(b)]).sort((a,b)=>a[0]<b[0]?-1:1),
  raw:Object.fromEntries(Object.entries(a[7]).map(([k,b])=>[k,digest(b)]))}
 return {plan,fingerprint:digest(Buffer.from(JSON.stringify(sourceWitness)))}
}
function sameObservation(before,now){const n=snapshot(now);need(n.fingerprint===before.fingerprint,'Actual aggregate source/runtime changed');return n}
function expectedMembers(role,manifest){
 if(role.id==='monolith')return monoMembers.slice()
 const ids=role.id==='str-oracle'?manifest.commands.map(x=>x.id):manifest.groups.find(g=>g.id===role.id)?.ids
 need(Array.isArray(ids)&&ids.length===role.commands.length,'Unexpected exact STR command member inventory')
 return ['receipt.json',...ids.flatMap(n=>{const p=String(n).padStart(3,'0');return[p+'.stdout',p+'.stderr']}),...(ids.includes(2)?['events.ndjson']:[])].sort()
}
// Production has no caller-supplied observer, provider, decoder or validator.
// Trusted workflow bootstrap authenticates the source-basis module and all
// copied W helper bytes before this module imports. The fixed source loader
// obtains fresh actual Git/source/runtime observations; account/effects gates
// remain separate. No synthetic source ingress.
export async function runCombinedAggregate(options={}){
 const completed=[]
 let stage='SOURCE',subject=null,run=null,providerVerified=false
 const held=(reason,detail={})=>({schema:'combined-q1-aggregate-result/1',authority:'shadow-only',status:'HELD',aggregateParity:false,promotionAllowed:false,protectedAuthority:false,
  failedStage:stage,reason,subject,run,completed:[...completed],providerAuthentication:providerVerified?'VERIFIED_BY_REVIEWED_PROVIDER_ADAPTER':'UNVERIFIED_HOLD',...detail})
 try{
  need(keys(options,['needs']),'Only actual provider needs input is accepted')
  const {needs}=options
  const {observe}=await createAggregateObserver()
  need(typeof observe==='function','Actual independent source observer unavailable')
  const input=observe(),before=snapshot(input),plan=before.plan
  subject=plan.subject;run=plan.run;completed.push('source-plan')
  stage='PROVIDER'
  const auth=await authenticateCombinedProvider({plan,needs})
  need(keys(auth,['provider','archives','timings','qualification'])&&auth.qualification==='ACTUAL_PROVIDER_TRANSPORT_AUTHENTICATED_NATIVE_PAYLOAD_SOURCE_AND_EFFECTS_SEPARATELY_REQUIRED','Actual reviewed provider transport result absent')
  const {provider,archives,timings}=auth
  const bound=verifyRoleBindings(...input.basisArgs,plan,provider)
  need(bound.qualification==='TRANSPORT_SHAPE_ONLY_NOT_ACTUAL_PROVIDER_AUTHENTICATION'&&bound.promotionAllowed===false,'Invalid provider role binding scope')
  exactArchiveRoster(plan,bound.bindings,archives)
  need(Array.isArray(timings)&&eq(timings.map(r=>r.lane),all),'Missing full authenticated timing roster')
  providerVerified=true;completed.push('provider-role-archives')
  stage='POST_PROVIDER_SOURCE'
  const post=observe();sameObservation(before,post)
  // Use exact post-provider actual observations, but compare each against the
  // initial detached fingerprint. No role validator can consume stale cached source.
  stage='RH'
  const rhArchives=rhIds.map(lane=>{const b=bound.bindings.find(x=>x.lane===lane);return{lane,artifactId:b.artifactId,archiveSHA256:b.sha256,bytes:archives.get(lane)}})
  // RH validator is synchronous and requires a fresh synchronous observation
  // from approved checkout observer. Promise-returning observer is not allowed (initial observation also refuses it).
  const rhReobserve=()=>{const x=observe();sameObservation(before,x);return x.rh}
  const rh=verifyCombinedRh(post.basisArgs,plan,post.rh.observed,rhArchives,bound.bindings,decodeVerifiedRHArchive,post.rh.runtime,post.rh.runnerTemp,rhReobserve)
  need(rh.qualification==='RH_NATIVE_SEMANTIC_PARITY_ONLY_PROVIDER_AND_ORDINARY_REQUIRED'&&rh.promotionAllowed===false&&eq(rh.subject,subject)&&eq(rh.run,run),'RH parity scope differs')
  completed.push('rh-native-per-file-parity')
  stage='CORE'
  const coreAfter=observe();sameObservation(before,coreAfter)
  const core=compareCombinedCore({basisArgs:coreAfter.basisArgs,presentedPlan:plan,provider,observedBefore:input.core,observedAfter:coreAfter.core,archives:only(archives,coreIds),decodeVerifiedCoreArchive,timings:timings.filter(t=>coreIds.includes(t.lane))})
  need(core.qualification==='CORE_COMPARATOR_ONLY_ACTUAL_PROVIDER_DECODER_NATIVE_AND_IGNORED_EFFECTS_HELD'&&core.commandCount===50&&core.promotionAllowed===false&&core.ordinaryFullOracle?.validatedByCore===false&&eq(core.source,subject)&&eq(core.run,run),'Core comparator scope differs')
  completed.push('core-direct-command-and-site-parity')
  stage='STR_AND_MONOLITH'
  const strBefore=observe();sameObservation(before,strBefore)
  const [basis,basisBytes,basisSHA,approvalBytes,approvalSHA,addedBytes,sourceRun,raw]=strBefore.basisArgs,manifest=JSON.parse(raw.strManifest.toString('utf8'))
  const decodeAuthenticatedZIP=async(bytes,{role,artifact})=>{
   const b=bound.bindings.find(x=>x.lane===role.id)
   need(b&&b.artifactId===artifact.artifactId&&b.sha256===artifact.sha256&&digest(bytes)===b.sha256,'STR/ordinary archive identity differs')
   return decodeVerifiedCombinedArchive({bytes:Buffer.from(bytes),expectedDigest:b.sha256,lane:role.id,format:role.format,expectedMembers:expectedMembers(role,manifest)})
  }
  // Actual STR adapter invokes actual imported verifyMonolithBundle on the
  // seven-member genuine ordinary archive itself; do not repeat that expensive
  // pure raw parse, relabel the ordinary role, or substitute a synthetic receipt.
  const str=await composeCombinedSTR({basis,basisBytes,basisSHA,approvalBytes,approvalSHA,addedBytes,run:sourceRun,raw,plan,planBytes:Buffer.from(JSON.stringify(plan)+'\n'),provider,archives:only(archives,strIds),udirect:strBefore.strDirect,umonolith:strBefore.monolith},{decodeAuthenticatedZIP})
  need(str.schema==='combined-q1-str-adapter-result/1'&&str.promotionAllowed===false&&str.protectedAuthority===false&&str.combinedSTRParity===false&&str.commands===53&&str.leaves===244&&str.sourceFiles===64&&str.directParity?.semanticParity===true&&str.ordinary?.ordinaryOriginalExitAndRawBytesConsistent===true&&str.ordinary?.ordinaryFullCheckProjection===false&&str.ordinary?.ordinaryStrEnvironmentStatus==='UNOBSERVED_HOLD','Unexpected STR/ordinary scope or unsupported environment promotion')
  completed.push('str-direct-command-and-leaf-parity','ordinary-original-command-raw-consistency')
  stage='FINAL_SOURCE_AND_ARCHIVES'
  const final=observe();sameObservation(before,final)
  exactArchiveRoster(plan,bound.bindings,archives)
  completed.push('final-source-archive-recheck')
  stage='QUALIFICATION'
  return held('UNOBSERVED_ORDINARY_EFFECTIVE_STR_ENVIRONMENT_AND_TRANSIENT_EFFECTS',{rh:{scope:rh.scope,summary:rh.summary,nativeSuiteCounts:rh.nativeSuiteCounts},core:{commands:core.commandCount,siteProof:core.rawSiteProof},str:{directParity:true,commands:53,leaves:244,sourceFiles:64},ordinary:{originalCommandRawConsistent:true,fullProjection:false,environmentStatus:'UNOBSERVED_HOLD'},transientEffects:'UNMEASURED_HOLD'})
 }catch{
  // Do not log arbitrary provider/child errors which could expose raw credentials.
  // Failed validation cannot be turned into a successful full comparison.
  return held('REQUIRED_OBSERVATION_OR_VALIDATION_REFUSED')
 }
}