// Dedicated-bay source binding against fresh main. Reuse the exact G108 source
// account verification, NOT the rejected G108 mast geometry as an input. Keep
// that complete unmerged checkpoint recoverable at its immutable commit/tree.
// No native producer, prior receipt, or shared source is changed here.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const defaultRoot=fileURLToPath(new URL('../../../',import.meta.url))
const pinned={
 actualMain:'f3119c03c23e12c000ce24281ccf506b1690e64c',
 mergedPR:1884,mergedHead:'636d21be2644a89ab95719ff7ddd729f9969794c',
 mergeCommit:'9193e906da54bd17dd736d48f4c93f933dd194fd',
 sourceReceipt:{path:'project/had/studies/wet-terminal-result.json',blob:'eddf2d3e5fc43bc7b656e3bb632000341e245188'},
 reentryReceipt:{path:'project/str/studies/court-east-haunch-reentry-replay.json',blob:'08d7b0aa199646bff5423af08355bb5408ea5d9b'},
 subsequentUnionDiagnostic:{issue:1477,comment:8084238930,scope:'post-merge bounded body diagnostic, not a merged physical joint or support source'},
 historicalReceiverCheckpoint:{
  commit:'44243e30217b10e618b4e2a164f9ff55d3f38742',tree:'67e98b121cf356940965a54ee57404e2fb3a5950',
  issue:1477,comment:8091133707,computationalInput:false,
  paths:{
   'project/had/studies/wet-receiver-geometry.mjs':'024645bc897e580ef5858add5da6dd873ff83b94',
   'project/had/studies/wet-receiver-geometry.test.mjs':'485832aa6cbc98e1dabffcd2db9b2aa1956cc5c8',
   'project/had/studies/wet-receiver-plan.svg':'5b8bbc0274af5247d3f0f2fbd0e9cdc6fcf4191f',
   'project/had/studies/wet-receiver-provenance.mjs':'15c27fcba835d7a444222f7861605de166b9e49b',
   'project/had/studies/wet-receiver-provenance.test.mjs':'b1fa6a51dc1bf19b5840b5ce3d9bb1fef3728d01',
   'project/had/studies/wet-receiver-result.json':'9f13e43776bb7134f3f99142294a45c0b85ede1a',
   'project/had/studies/wet-receiver-retention.mjs':'697b34634d59197845dcb4dbaa8db0627edaefe1',
   'project/had/studies/wet-receiver-retention.test.mjs':'7ab1919dbe49ff98a49906e9374df35624ad3186',
   'project/had/studies/wet-receiver.mjs':'82b0643b5bd8c350d782bf0e5b9e1cd326cee2e3',
   'project/had/wet-receiver-result.md':'0a4e6b47457867b09e74e2b0ec4d712c1d35fdb7',
  },
  scope:'Immutable unmerged rejection, retained for audit; absence of the old object in a shallow checkout does not supply or invalidate current merged source geometry. No copied rejected candidate is used as source.'},
}
const hash=data=>createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex')
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
function fileReader(workdir){
 const root=resolve(workdir)
 return path=>{
  assert(typeof path==='string'&&path.length>0&&!path.includes('\\'),'Invalid source path')
  const absolute=resolve(root,path)
  assert(absolute.startsWith(root+sep),'Source path outside explicit workdir')
  return readFileSync(absolute)
 }
}
const recordRows=values=>values.map(({path,blob})=>({path,blob}))

/** Optional exact Git object readback. No network/fetch, ref lookup, or mutable
 * branch-file read; deterministic current source account needs no old checkout. */
export function verifyOptionalHistoricalReceiverCheckpoint(workdir=defaultRoot){
 const h=pinned.historicalReceiverCheckpoint
 const run=(args)=>spawnSync('git',['-C',resolve(workdir),...args],{maxBuffer:16*1024*1024})
 const available=run(['cat-file','-e',h.commit+'^{commit}'])
 if(available.error?.code==='ENOENT'||available.status!==0)return false
 const read=args=>{const got=run(args);assert.equal(got.status,0,`Historical checkpoint object read failed: ${args.join(' ')}`);return got.stdout}
 assert.equal(read(['rev-parse',h.commit+'^{tree}']).toString().trim(),h.tree,'Historical tree mismatch')
 for(const [path,blob] of Object.entries(h.paths))assert.equal(hash(read(['show',`${h.commit}:${path}`])),blob,`Historical byte identity mismatch: ${path}`)
 const old=JSON.parse(read(['show',`${h.commit}:project/had/studies/wet-receiver-result.json`]))
 for(const flag of ['completeRouteProved','physicalAcceptance','siteAcceptance','adoptedHouse'])assert.equal(old[flag],false)
 return true
}

export function bindWetDedicatedBayProvenance(workdir=defaultRoot){
 verifyOptionalHistoricalReceiverCheckpoint(workdir)
 const read=fileReader(workdir), receiptBytes=read(pinned.sourceReceipt.path)
 assert.equal(hash(receiptBytes),pinned.sourceReceipt.blob,'Merged wet-terminal receipt changed; fresh native source binding required')
 const sourceReceipt=JSON.parse(receiptBytes.toString())
 assert.equal(sourceReceipt.schema,'had-wet-terminal-result/1')
 assert.equal(sourceReceipt.units,'mm')
 const source=sourceReceipt.source
 assert.equal(source.occupied.id,'HAD-SERVICES-02')
 assert.equal(source.geometry.shell,12000)
 const groups={
  methods:Object.entries(sourceReceipt.methods).map(([path,blob])=>({path:'project/had/studies/'+path,blob})),
  direct:recordRows(Object.values(source.sources)),
  fitted:recordRows(source.fittedSourceAccount),
  predecessor:recordRows(source.predecessor.sourceAccount),
  occupied:Object.entries(source.occupied.identities).map(([path,blob])=>({path,blob})),
 }
 const expectedCounts={methods:16,direct:13,fitted:43,predecessor:14,occupied:50}
 const verified=new Map()
 for(const [group,rows] of Object.entries(groups)){
  assert.equal(rows.length,expectedCounts[group],`Incomplete ${group} source account`)
  assert.equal(new Set(rows.map(r=>r.path)).size,rows.length,`Duplicate ${group} source path`)
  for(const {path,blob} of rows){
   assert.match(blob,/^[0-9a-f]{40}$/)
   if(verified.has(path))assert.equal(verified.get(path),blob,`Conflicting source accounts: ${path}`)
   else {assert.equal(hash(read(path)),blob,`Source drift requires native recompilation: ${path}`);verified.set(path,blob)}
  }
 }
 // The newer STR replay is a separate retained finite-inventory screen. Reuse
 // its exact source reservations, not its conclusion for its different haunch.
 // Null axes remain unbound; no detailed support or physical acceptance follows.
 const reentryBytes=read(pinned.reentryReceipt.path)
 assert.equal(hash(reentryBytes),pinned.reentryReceipt.blob,'STR reentry receipt changed; fresh native reconciliation required')
 const reentryReceipt=JSON.parse(reentryBytes)
 assert.equal(reentryReceipt.schema,'str-court-east-haunch-reentry/1')
 const reentrySources=Object.values(reentryReceipt.sources),reentryChecks=reentryReceipt.checks
 assert.equal(reentrySources.length,24)
 assert.equal(new Set(reentrySources.map(s=>s.path)).size,24)
 const reentryMap=new Map()
 for(const spec of reentrySources){
  const bytes=read(spec.path)
  assert.equal(hash(bytes),spec.blob,`STR reentry source drift: ${spec.path}`)
  assert.equal(digest(JSON.parse(bytes)),spec.projectionSha256,`STR reentry source projection drift: ${spec.path}`)
  if(verified.has(spec.path))assert.equal(verified.get(spec.path),spec.blob,`Conflicting retained source accounts: ${spec.path}`)
  reentryMap.set(spec.path,spec.blob)
 }
 assert.equal(reentryChecks.length,74)
 assert.equal(new Set(reentryChecks.map(c=>c.id)).size,74)
 let rowSourceReferences=0
 const referenced=new Set()
 for(const check of reentryChecks){
  const {identity,...row}=check
  assert.equal(digest({haunch:reentryReceipt.haunch.boxXYZXYZMm,...row}),identity,`Changed STR reentry check: ${row.id}`)
  assert.equal(row.axesXYZMm.length,3)
  assert(row.axesXYZMm.some(Boolean)&&row.axesXYZMm.every(iv=>iv===null||iv.length===2&&iv.every(Number.isFinite)&&iv[0]<=iv[1]),`Malformed STR axis: ${row.id}`)
  for(const [path,blob] of Object.entries(row.sourceBlobs)){
   assert.equal(reentryMap.get(path),blob,`Unbound STR reentry check source: ${row.id} ${path}`)
   referenced.add(path);rowSourceReferences++
  }
 }
 assert.equal(rowSourceReferences,107)
 assert.equal(referenced.size,10)
 const {status}=reentryReceipt
 assert.equal(status.allRepresentedComparisonsSeparated,true)
 assert.deepEqual(status.nonSeparatedComparisons,[])
 for(const field of ['completeActualFiniteServiceInventoryBound','actualSupportAndFixingsBound','materialBoundaryAdmission','finishedRenewalAdmission','HADadmitted','MATadmitted','RWTadmitted','structuralAdequacyAccepted','constructionReadiness'])assert.equal(status[field],false)
 const load=name=>JSON.parse(read(source.sources[name].path).toString())
 const receiver=load('receiver'),dock=load('dock'),material=load('material'),wide=load('wide'),pavilion=load('predecessor'),pavilionCase=load('predecessorCase')
 assert.deepEqual(source.protectedPlan.eastReceiver,receiver.east.receiverBounds)
 assert.deepEqual(source.protectedPlan.eastSpill,receiver.east.blockedOutletSpill.requiredContinuation)
 assert.deepEqual(source.foulStack,dock.dock.foulStack)
 assert.deepEqual(source.foulStack,material.eastFoulExit.externalDownstackBodyTerritory)
 assert.deepEqual(source.wideCapture.package,wide.package)
 assert.deepEqual(source.wideCapture.stages,wide.stages)
 const sweeps=sourceReceipt.utilityRemoval.stages.map(({id,box})=>({id,box}))
 assert.deepEqual(sweeps.slice(1).map(v=>v.box),wide.stages.map(v=>v.box))
 const initial=[...wide.package.slice(0,3),...wide.package.slice(3)]
 initial[2]-=wide.release.capturedHeadInitialTravelMM
 initial[5]+=wide.release.capturedHeadInitialTravelMM
 assert.deepEqual(sweeps[0].box,initial)
 assert.equal(sweeps.length,4)
 const flags={completeRouteProved:sourceReceipt.completeRouteProved,physicalAcceptance:sourceReceipt.physicalAcceptance,
  siteAcceptance:sourceReceipt.siteAcceptance,adoptedHouse:sourceReceipt.adoptedHouse,
  fanAllReservationsPositive:sourceReceipt.fan.allReservationsPositive}
 assert.ok(Object.values(flags).every(v=>v===false),'Do not inherit acceptance from a different receipt')
 assert.equal(sourceReceipt.constraints.walkway.utilityCarrier,false)
 assert.equal(sourceReceipt.constraints.walkway.sharedStructure,false)
 assert.equal(sourceReceipt.constraints.sourceTopology.independentHouseIndoorCutsRequired,true)
 assert.equal(sourceReceipt.constraints.sourceTopology.selectedInterbuildingWetLegs,4)
 assert.equal(sourceReceipt.constraints.actualSourcePressure,null)
 assert.equal(sourceReceipt.constraints.actualIndependentReceiving,null)
 assert.equal(receiver.physicalEventPerformed,false)
 assert.equal(receiver.siteAccepted,false)
 // Re-derive these directly from exact already-bound pavilion and case receipts;
 // no approximate drawing coordinates or newly invented arrival conditions.
 const access=pavilion.access,renewal=sourceReceipt.renewalInput
 assert.deepEqual(access.house,renewal.house)
 assert.deepEqual(access.pavilion.body,pavilionCase.pavilion.body)
 assert.deepEqual(access.pavilion.working,renewal.cargo)
 assert.deepEqual(access.walkway.outerBands,renewal.walkwayRects)
 assert.deepEqual(pavilion.basis.coldAxes,sourceReceipt.constraints.sourceTopology.existingHousePressureAxes)
 assert.deepEqual(pavilion.basis.door.rawY,source.geometry.opening.rawY)
 assert.equal(access.walkway.utilityCarrier,false)
 assert.equal(access.walkway.sharedStructure,false)
 assert.equal(access.walkway.enclosed,false)
 assert.equal(access.walkway.independentSupport,true)
 assert.equal(access.walkway.actualFoundation,null)
 assert.equal(access.walkway.siteGradeZ,null)
 assert.equal(access.cargo.simultaneousExchanges,false)
 assert.equal(access.operationalPermission,false)
 assert.equal(pavilion.physicalAcceptance,false)
 const upstream={schema:'had-wet-dedicated-bay-source-account/1',...structuredClone(pinned),groups,groupCounts:expectedCounts,
  verifiedRecordCount:Object.values(expectedCounts).reduce((a,b)=>a+b,0),verifiedUniquePathCount:verified.size,
  reentry:{sourceCount:reentrySources.length,checksCount:reentryChecks.length,rowSourceReferences,rowUniqueSourcePaths:referenced.size,
   sources:reentrySources,checks:reentryChecks.map(({id,identity,sourceBlobs})=>({id,identity,sourceBlobs})),status,
   combinedUniqueConstituentPathCount:new Set([...verified.keys(),...reentryMap.keys()]).size,
   scope:'Exact STR source reservations only. Prior demonstratedSeparation is for the native haunch, not a new HAD candidate. Every null axis remains unbound.'},
  priorFlags:flags,scope:'Exact merged conditional receipt and constituent bytes; historical G108 retained for audit only; changed inputs require fresh native reconciliation, not copied authority.'}
 const wallSupport=source.geometry.outerServiceArch.supports,[wx0,wx1]=wallSupport.fullX
 const [wy0,wy1]=[wallSupport.source.route.a[1],wallSupport.source.route.b[1]].sort((a,b)=>a-b)
 assert.equal(wallSupport.source.blob,verified.get(wallSupport.source.path))
 const wallSupportBeamPlan=[wx0,wy0,wx1-wx0,wy1-wy0]
 const wallSupportNodePlans=wallSupport.nodeAxesY.map(y=>[wallSupport.axisX-wallSupport.nodePlan[0]/2,y-wallSupport.nodePlan[1]/2,...wallSupport.nodePlan])
 return {sourceReceipt,upstream,geometry:{foulStack:source.foulStack,galleryPlan:sourceReceipt.renewal.crossing.galleryPlan,
  protectedPlan:source.protectedPlan,weatherFaceX:source.geometry.trialWeatherFaceX,wallSupport,wallSupportBeamPlan,wallSupportNodePlans,
  wallSupportScope:'Conditional native common-support envelope only, actual footing and load qualification absent.',
  receiver:receiver.east,cartridgePlan:receiver.east.terminal.grossPlan,stageFeetPlan:source.geometry.stageFeetPlan,
  reentryChecks,
  pavilionBody:access.pavilion.body,pavilionWorking:access.pavilion.working,pavilionAccess:access,
  walkwayBands:access.walkway.outerBands,walkwayPosts:access.walkway.postEnvelopeRectangles,walkway:access.walkway,
  cargoOperations:access.cargo.equipment,frontApproach:access.sourceApproach,frontDoor:access.frontDoor,
  existingHouseColdAxes:pavilion.basis.coldAxes,houseEntry:source.geometry.opening,
  house:renewal.house,dryRects:renewal.dryRects,predecessorFirstRest:renewal.firstRest,
  fanEnvelopeRoutes:[...sourceReceipt.fan.lower.routes,...sourceReceipt.fan.exterior.routes]},utilitySweeps:sweeps,priorFlags:flags}
}

/** Exact account readback; never credit an altered or incomplete account. */
export function verifyWetDedicatedBayProvenance(upstream,workdir=defaultRoot){
 assert.deepEqual(upstream,bindWetDedicatedBayProvenance(workdir).upstream,'Stale or altered wet-dedicated-bay source account')
 return true
}
