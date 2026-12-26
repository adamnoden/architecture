// Q1 STR combined semantic adapter. Provider transport/source auth is separate.
// This module never dispatches, downloads, launches, accepts a protected gate,
// or treats a transport-shape result as an authenticated provider assertion.
import {createHash} from 'node:crypto';
import {MANIFEST_SHA,SOURCE,validateManifest,verifyReceipts,verifyPayload,strictJson} from './str-contract.mjs';
import {verifyRoleBindings} from '../shared/combined-role-contract.mjs';
import {verifyMonolithBundle} from '../shared/monolith-runner.mjs';
const roles=['str-1','str-2','str-3','str-4','str-5','str-oracle','monolith'];
const directRoles=roles.slice(0,6);
const need=(v,m)=>{if(!v)throw Error(m)};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const digest=b=>createHash('sha256').update(b).digest('hex');
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==='string'&&/^[1-9][0-9]*$/.test(x);

function rolesForSTR(plan,manifest){
 const selected=roles.map(lane=>{const m=plan.roles.filter(x=>x.id===lane);need(m.length===1,'Missing/duplicate STR role');return m[0]});
 for(const role of selected.slice(0,6)){
  const oracle=role.id==='str-oracle',ids=oracle?manifest.commands.map(x=>x.id):manifest.groups.find(x=>x.id===role.id)?.ids;
  need(Array.isArray(ids)&&role.role===(oracle?'str-direct-oracle':'str-candidate')&&role.format==='str-raw-command-zip'&&eq(role.commands,ids.map(n=>manifest.commands[n-1].argv))&&eq(role.files,role.id==='str-1'||oracle?manifest.tests.map(t=>t.file):[]),'Wrong direct STR role/command/file coverage');
 }
 const ordinary=selected.at(-1);
 need(ordinary.role==='ordinary-full-oracle'&&ordinary.format==='ordinary-full-raw-zip'&&eq(ordinary.commands,[['npm','run','check']])&&eq(ordinary.files,[]),'Wrong ordinary full oracle role');
 return selected;
}

// Pure exact direct payload composition. An input map here is not provider
// authentication; production entry below always obtains it via shared decoder.
export function compareDirectSTR(manifest,ctx,entriesByRole){
 need(entriesByRole instanceof Map&&entriesByRole.size===6&&directRoles.every(l=>entriesByRole.has(l)),'Missing/foreign direct STR lane');
 const receipts=directRoles.map(lane=>{
  const entries=entriesByRole.get(lane);need(entries instanceof Map,'Missing direct archive members');
  const r=strictJson(entries.get('receipt.json'),true);
  need(r.lane===lane,'Direct STR receipt lane relabelled');
  need(verifyPayload(r,entries),'Direct STR raw payload mismatch');
  return r;
 });
 const direct=verifyReceipts(manifest,ctx,receipts);
 need(direct.semanticParity===true&&direct.tests===244&&direct.commands===53&&direct.protectedAuthority===false,'Direct STR semantic scope differs');
 return {direct,oracle:receipts.at(-1),sourceFiles:manifest.tests.length};
}
function rawMember(bytes,claim){
 return Buffer.isBuffer(bytes)&&keys(claim,['bytes','sha256'])&&Number.isSafeInteger(claim.bytes)&&claim.bytes>=0&&claim.bytes===bytes.length&&sha(claim.sha256)&&digest(bytes)===claim.sha256;
}
// Require the real monolith validator, its actual raw member set, and exact W
// identity. Current monolith wrapper explicitly never observes the descendant
// STR environment. Ordinary full projection remains held: no synthetic env,
// direct oracle relabel, or substitute stdout-only acceptance.
export function compareOrdinaryBoundary(ordinaryExpected,entries,verifiedMonolith,oracle){
 need(entries instanceof Map&&eq([...entries.keys()].sort(),['after.site.json','after.snapshot.json','before.site.json','before.snapshot.json','receipt.json','stderr.raw','stdout.raw']),'Missing/foreign ordinary archive member');
 const receipt=strictJson(entries.get('receipt.json'));
 need(receipt.schema==='combined-q1-monolith-receipt/1'&&receipt.lane==='monolith'&&receipt.authority==='shadow-only'&&receipt.promotionAllowed===false&&eq(receipt.identity,ordinaryExpected.identity)&&eq(receipt.role,ordinaryExpected.role)&&receipt.approvalSHA===ordinaryExpected.approvalSHA&&receipt.planSHA===ordinaryExpected.planSHA&&eq(receipt.helpers,ordinaryExpected.helpers)&&eq(receipt.runtime,ordinaryExpected.runtime)&&receipt.providerAuthentication==='EXTERNAL_REQUIRED'&&receipt.transientEffects==='UNMEASURED_HOLD','Ordinary receipt source/role differs');
 need(verifiedMonolith&&verifiedMonolith.schema==='combined-q1-monolith-validated-projection/1'&&eq(verifiedMonolith.identity,ordinaryExpected.identity)&&eq(verifiedMonolith.role,ordinaryExpected.role)&&verifiedMonolith.authority==='shadow-only'&&verifiedMonolith.providerAuthentication==='EXTERNAL_REQUIRED'&&verifiedMonolith.promotionAllowed===false,'Missing real ordinary bundle consistency result');
 const ex=receipt.execution;
 need(eq(ex,verifiedMonolith.execution)&&eq(ex.actual,['npm','run','check'])&&ex.exitCode===0&&ex.signal===null&&ex.timedOut===false&&ex.interrupted===null&&Number.isFinite(ex.durationMs)&&ex.durationMs>0,'Ordinary full original command failed or differs');
 need(rawMember(entries.get('stdout.raw'),ex.stdout)&&rawMember(entries.get('stderr.raw'),ex.stderr),'Actual full ordinary raw output bytes differ');
 need(sha(oracle.before.trackedDigest)&&verifiedMonolith.trackedBefore===oracle.before.trackedDigest&&verifiedMonolith.trackedAfter===verifiedMonolith.trackedBefore&&receipt.trackedBefore===verifiedMonolith.trackedBefore&&receipt.trackedAfter===verifiedMonolith.trackedAfter,'Ordinary tracked source baseline differs');
 // Ordinary npm check can change ignored Vite/cache files across aliases.
 // Its exact before/after ignored/site receipts are validated by monolith
 // contract. Do not conflate these with direct STR baseline or claim effects.
 need(receipt.ordinaryStrEnvironment===null&&receipt.ordinaryStrEnvironmentStatus==='UNOBSERVED_HOLD'&&verifiedMonolith.ordinaryStrEnvironmentStatus==='UNOBSERVED_HOLD'&&verifiedMonolith.ordinaryStrProjectionEligible===false&&verifiedMonolith.transientEffects==='UNMEASURED_HOLD','Unexpected ordinary environment/effect admission');
 return {ordinaryOriginalExitAndRawBytesConsistent:true,ordinaryFullCheckProjection:false,ordinaryProjectionBlocker:'UNOBSERVED_EFFECTIVE_STR_DESCENDANT_ENVIRONMENT',ordinaryStrEnvironmentStatus:'UNOBSERVED_HOLD',ordinaryIgnoredSiteEffects:'VALIDATED_BY_MONOLITH_CONTRACT_TRANSIENT_HOLD',ordinaryStdoutSHA256:ex.stdout.sha256,ordinaryStderrSHA256:ex.stderr.sha256,ordinaryStderrAttribution:'GLOBAL_ONLY'};
}
// Actual intended adapter boundary. Provider metadata and original ZIP bytes
// are obtained independently by the shared authorizer before calling this.
// decodeVerifiedArchive is the shared reviewed decoder, not a local trust
// predicate. It must bind raw bytes to exact unique canonical members, verify
// central/local names/CRC/limits/traversal and reject any provider mismatch.
// verifyMonolithBundle is imported from the actual selected-W shared monolith contract.
// Neither decoder nor any result here grants provider authority by itself.
export async function composeCombinedSTR(args,{decodeAuthenticatedZIP}){
 need(typeof decodeAuthenticatedZIP==='function','External reviewed actual archive decoder required');
 const {basis,basisBytes,basisSHA,approvalBytes,approvalSHA,addedBytes,run,raw,plan,planBytes,provider,archives,udirect,umonolith}=args;
 const bound=verifyRoleBindings(basis,basisBytes,basisSHA,approvalBytes,approvalSHA,addedBytes,run,raw,plan,provider);
 need(bound.qualification==='TRANSPORT_SHAPE_ONLY_NOT_ACTUAL_PROVIDER_AUTHENTICATION'&&bound.promotionAllowed===false,'Unexpected shared role transport scope');
 need(Buffer.isBuffer(planBytes)&&eq(strictJson(planBytes),plan),'Exact independently rebuilt plan raw bytes required');
 const manifest=JSON.parse(Buffer.from(raw.strManifest).toString('utf8')),pkg=JSON.parse(Buffer.from(raw.package).toString('utf8'));
 validateManifest(manifest,pkg.scripts['test:str'],raw.strManifest);
 const required=rolesForSTR(plan,manifest);
 need(archives instanceof Map&&archives.size===7&&roles.every(l=>archives.has(l)),'Missing/foreign independently acquired raw archive');
 need(keys(udirect,['runtime','baseline','runnerTemp','nodeExecutable'])&&keys(umonolith,['runtime']),'Missing independent actual runtime/snapshot/monolith-helper context');
 const identity={source:SOURCE,executed:plan.subject.executed,executionBasisSHA:plan.subject.executionBasisSHA,runId:plan.run.runId,attempt:plan.run.attempt};
 need(eq(plan.subject.reviewed,SOURCE)&&identity.executionBasisSHA===digest(basisBytes)&&plan.subject.approvalSHA===digest(approvalBytes),'STR selected source/approval mismatch');
 const additions=JSON.parse(Buffer.from(approvalBytes).toString('utf8')).additions.map(({rawSHA256,...rest})=>rest);
 const helperDigests=Object.fromEntries(['contract','runner','reporter','runtime'].map(k=>{
  const p='scripts/ci-shadow/q1-combined/str/str-'+k+'.mjs',b=addedBytes.get(p);
  need(Buffer.isBuffer(b),'Missing approved STR helper '+p);return [k,digest(b)]
 }));
 const ctx={identity,manifestBytes:raw.strManifest,manifestSHA:MANIFEST_SHA,packageScript:pkg.scripts['test:str'],executionBasis:basis,executionBasisBytes:basisBytes,approvedChanges:additions,baseline:udirect.baseline,runtime:udirect.runtime,runnerTemp:udirect.runnerTemp,nodeExecutable:udirect.nodeExecutable,helperDigests};
 const decoded=new Map(),seenJob=new Set(),seenArtifact=new Set();
 for(const role of required){
  const binding=bound.bindings.find(x=>x.lane===role.id),job=provider.jobs.find(x=>x.name===role.jobName),artifact=provider.artifacts.find(x=>x.name===role.artifactName),archive=archives.get(role.id);
  need(binding&&binding.role===role.role&&job&&artifact&&id(job.jobId)&&id(artifact.artifactId)&&!seenJob.has(job.jobId)&&!seenArtifact.has(artifact.artifactId)&&artifact.artifactId===binding.artifactId&&artifact.sha256===binding.sha256,'Duplicate/wrong external role identity');
  seenJob.add(job.jobId);seenArtifact.add(artifact.artifactId);
  // Original provider ZIP: digest independent of a manifest supplied inside.
  need(Buffer.isBuffer(archive)&&archive.length>=22&&archive.subarray(0,4).equals(Buffer.from([0x50,0x4b,0x03,0x04]))&&digest(archive)===binding.sha256,'Original raw role ZIP bytes differ');
  const members=await decodeAuthenticatedZIP(archive,{role,job,artifact,run:plan.run,subject:plan.subject});
  need(members instanceof Map&&members.size>0&&[...members.values()].every(Buffer.isBuffer)&&digest(archive)===binding.sha256,'Missing verified raw ZIP member map or archive changed');
  decoded.set(role.id,new Map([...members].map(([name,b])=>[name,Buffer.from(b)])));
 }
 const directs=new Map(directRoles.map(l=>[l,decoded.get(l)]));
 const checked=compareDirectSTR(manifest,ctx,directs);
 const monoPaths={runner:'shared/monolith-runner.mjs',contract:'shared/combined-role-contract.mjs',strRuntime:'str/str-runtime.mjs',strContract:'str/str-contract.mjs'};
 const monoHelpers=Object.fromEntries(Object.entries(monoPaths).map(([k,path])=>{const b=addedBytes.get('scripts/ci-shadow/q1-combined/'+path);need(Buffer.isBuffer(b),'Missing approved monolith helper '+path);return [k,digest(b)]}));
 // Plant's exact runner planSHA is SHA256(JSON.stringify(plan)), no LF;
 // raw plan bytes above are separately checked as canonical LF JSON.
 const ordinaryRole=required.at(-1),ordinaryExpected={identity,role:ordinaryRole,approvalSHA:plan.subject.approvalSHA,planSHA:digest(Buffer.from(JSON.stringify(plan))),helpers:monoHelpers,runtime:umonolith.runtime};
 const ordinaryEntries=decoded.get('monolith');
 const verified=await verifyMonolithBundle(ordinaryExpected,ordinaryEntries);
 const ordinary=compareOrdinaryBoundary(ordinaryExpected,ordinaryEntries,verified,checked.oracle);
 return {schema:'combined-q1-str-adapter-result/1',authority:'shadow-only',providerAuthentication:'EXTERNAL_REQUIRED',promotionAllowed:false,combinedSTRParity:false,sourceFiles:checked.sourceFiles,commands:53,leaves:244,directParity:checked.direct,ordinary,transientEffects:'UNMEASURED_HOLD',protectedAuthority:false,qualification:'HELD_PENDING_ACTUAL_ORDINARY_EFFECTIVE_STR_ENV_AND_EXTERNAL_PROVIDER_EFFECTS'};
}
