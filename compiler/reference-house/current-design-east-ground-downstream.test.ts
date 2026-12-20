import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cpSync,mkdtempSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import test from 'node:test'

// Actual source mutations run only in a disposable mirror: parallel tests and the
// developer checkout cannot see changed geometry or restored stale source bytes.
test('east downstream source edits invalidate saved evidence and recompute the actual compiler result',()=>{
 const root=fileURLToPath(new URL('../../',import.meta.url))
 const parent=mkdtempSync(join(tmpdir(),'rwt-east-downstream-')),mirror=join(parent,'repository')
 try {
  cpSync(root,mirror,{recursive:true,filter:source=>{
   const first=relative(root,source).split(/[\\/]/)[0]
   return !['.git', 'node_modules', '.vitepress'].includes(first)
  }})
  symlinkSync(join(root,'node_modules'),join(mirror,'node_modules'),'dir')
  writeFileSync(join(mirror,'.east-downstream-proof.ts'),PROOF)
  const result=spawnSync(process.execPath,['--import','tsx','.east-downstream-proof.ts'],{cwd:mirror,encoding:'utf8',maxBuffer:8*1024*1024})
  assert.equal(result.status,0,result.stdout+'\n'+result.stderr)
  assert.match(result.stdout,/PASS: actual compiler source mutation/)
 }finally{rmSync(parent,{recursive:true,force:true})}
})

const PROOF=String.raw`import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {readGeorgianDesignSnapshot} from './compiler/reference-house/current-design/georgian-source.js'
import {prepareCurrentDesignCompile} from './compiler/reference-house/current-design/compile.js'
import {readEastGroundWarningSource} from './compiler/reference-house/current-design/east-ground-receiving.js'
import {resolveCurrentDesign} from './compiler/reference-house/current-design/resolve.js'
import {compileEngineeringDocument,readSteelPrecastDocument} from './compiler/reference-house/current-design/engineering-document.js'
const design=readGeorgianDesignSnapshot(), resolved=resolveCurrentDesign(design), compile=prepareCurrentDesignCompile(design)
const {receiving}=await compile.readEastGroundReceivingCase()
const digest=()=>readEastGroundWarningSource(resolved).sourceDigest
const request=(sourceDigest:string,downstreamFailure?:'high-blocked'|'low-blocked'|'shared-obstruction')=>({...receiving,containment:{...receiving.containment,warning:{configuration:'flush-independent-break',chamberWaterZMm:-1663,downstreamWaterZMm:-1800,sourceDigest,...(downstreamFailure?{downstreamFailure}:{})}}})
const originalDigest=digest(), original=await compile.eastGroundReceiving(request(originalDigest))
assert.equal(original.warning!.downstream.planGapMm,550)
assert.equal(original.warning!.downstream.rejectedSensitivity.dividerReserveMm,-1)
assert.equal(original.warning!.downstream.rejectedSensitivity.highFreeDischargeReserveMm,-21)
const nativeControl=(result:typeof original)=>Object.fromEntries(['schedule','containment','source','drawing','planDrawing'].map(key=>[key,result[key as keyof typeof result]]))
const sourcePath='project/rwt/studies/east-ground-downstream.json',sourceBytes=readFileSync(sourcePath,'utf8')
const outletPath='project/rwt/studies/east-ground-warning.json',outletBytes=readFileSync(outletPath,'utf8')
const guardPath='project/rwt/studies/east-ground-warning-observation.json',guardBytes=readFileSync(guardPath,'utf8')
try {
 const src=JSON.parse(sourceBytes), geometry=JSON.parse(outletBytes)
 const firstX=geometry.highProfileXZMm.at(-1)[0], endX=geometry.chamber.planMm[0]+geometry.chamber.planMm[2]
 const highEndY=geometry.highLaneYRangeMm[1], bed=geometry.highProfileXZMm.at(-1)[1]-100
 // Synthetic finite solid for mutation proof only; never a selected receiving detail.
 src.separator={extentXMm:[firstX,endX],extentYMm:[highEndY,highEndY+src.rejectedSensitivity.dividerThicknessMm],bottomZMm:bed,crestZMm:src.rejectedSensitivity.sharedStageZMm+1,upstreamJoinXMm:firstX,downstreamJoinXMm:endX,sealedBedZMm:bed}
 writeFileSync(sourcePath,JSON.stringify(src,null,2)+'\n')
 await assert.rejects(compile.eastGroundReceiving(request(originalDigest)),/Stale east ground warning source binding/)
 const dividerDigest=digest(), refreshed=await compile.eastGroundReceiving(request(dividerDigest))
 assert.notEqual(dividerDigest,originalDigest)
 assert.equal(refreshed.warning!.downstream.separator!.crestReserveAtSensitivityMm,1)
 assert.deepEqual(nativeControl(refreshed),nativeControl(original))
 src.separator.extentXMm[1]-=1
 writeFileSync(sourcePath,JSON.stringify(src,null,2)+'\n')
 await assert.rejects(compile.eastGroundReceiving(request(dividerDigest)),/Stale east ground warning source binding/)
 const bypass=await compile.eastGroundReceiving(request(digest()))
 assert.ok(bypass.warning!.downstream.failures.includes('SEPARATOR_DOWNSTREAM_END_BYPASS'))
 assert.equal(bypass.warning!.status,'rejected')
 assert.deepEqual(nativeControl(bypass),nativeControl(original))
 writeFileSync(sourcePath,sourceBytes)
 const outlet=JSON.parse(outletBytes);outlet.outletClearWidthMm-=1
 writeFileSync(outletPath,JSON.stringify(outlet,null,2)+'\n')
 await assert.rejects(compile.eastGroundReceiving(request(originalDigest)),/Stale east ground warning source binding/)
 const shifted=await compile.eastGroundReceiving(request(digest()))
 assert.equal(shifted.warning!.downstream.planGapMm,551)
 assert.deepEqual(nativeControl(shifted),nativeControl(original))
 writeFileSync(outletPath,outletBytes)
 const blocked=await compile.eastGroundReceiving(request(digest(),'shared-obstruction'))
 assert.equal(blocked.warning!.status,'rejected')
 assert.equal(blocked.warning!.downstream.emergencyAvailability,'rejected')
 assert.ok(blocked.warning!.downstream.failures.includes('SHARED_DOWNSTREAM_OBSTRUCTION'))
 assert.deepEqual(nativeControl(blocked),nativeControl(original))
 const highBlocked=await compile.eastGroundReceiving(request(digest(),'high-blocked'))
 const lowBlocked=await compile.eastGroundReceiving(request(digest(),'low-blocked'))
 assert.equal(highBlocked.warning!.status,'rejected')
 assert.equal(highBlocked.warning!.downstream.emergencyAvailability,'rejected')
 assert.ok(highBlocked.warning!.downstream.failures.includes('EMERGENCY_RECEIVING_ROUTE_BLOCKED'))
 assert.equal(lowBlocked.warning!.status,'withheld')
 assert.equal(lowBlocked.warning!.downstream.emergencyAvailability,'withheld')
 assert.ok(lowBlocked.warning!.downstream.holds.includes('HIGH_RECEIVING_ROUTE_UNBOUND'))
 for(const result of [highBlocked,lowBlocked]) {
  const {downstream}=result.warning!
  assert.equal(downstream.independence,'withheld')
  assert.equal(downstream.firstHarmMarginMm,null)
  assert.equal(downstream.dryExitMarginMm,null)
  assert.equal(downstream.warningBeforeHarm,'withheld')
  assert.equal(downstream.dryEscape,'withheld')
  assert.deepEqual(nativeControl(result),nativeControl(original))
 }

 const savedBase = readSteelPrecastDocument(design)
 const saved = (sourceDigest=digest(), downstreamWaterZMm=-1761) => {
   const {farEndWaterLevelMm, containment} = request(sourceDigest)
   return {...savedBase, stages: {eastGroundReceiving: {farEndWaterLevelMm,
     containment: {...containment, warning: {...containment.warning, downstreamWaterZMm}},
   }}}
 }
 const replay = (document: ReturnType<typeof saved>) => compileEngineeringDocument(JSON.parse(JSON.stringify(document)))
 const current = saved()
 const control = await replay(current)
 const warningOf = (bundle: typeof control) => bundle.engineering.eastGroundReceiving!.warning!
 const unrelated = (bundle: typeof control) => bundle.manifest.filter(row=>row.stage!=='eastGroundReceiving')
 const retainedEvidence = (bundle: typeof control) => {
   assert.deepEqual(unrelated(bundle),unrelated(control))
   assert.deepEqual(nativeControl(bundle.engineering.eastGroundReceiving!),nativeControl(original))
   assert.equal(warningOf(bundle).downstream.warningBeforeHarm,'withheld')
   assert.equal(warningOf(bundle).downstream.dryEscape,'withheld')
 }
 assert.equal(warningOf(control).hydraulics!.terminalTailwaterUpperZMm,-1760)
 assert.equal(warningOf(control).hydraulics!.status,'within-declared-screen')
 assert.equal(warningOf(control).observation.optical.status,'declared-geometry-clear')

 const highTailFailure = await replay(saved(digest(),-1760))
 assert.equal(warningOf(highTailFailure).source.sourceDigest,warningOf(control).source.sourceDigest)
 assert.notEqual(warningOf(highTailFailure).source.caseDigest,warningOf(control).source.caseDigest)
 assert.deepEqual(warningOf(highTailFailure).hydraulics!.failures,['terminal-tailwater-submerges-outlet'])
 retainedEvidence(highTailFailure)

 const invert = JSON.parse(outletBytes)
 invert.highProfileXZMm.at(-1)[1]-=1
 writeFileSync(outletPath,JSON.stringify(invert,null,2)+'\n')
 await assert.rejects(replay(current),/Stale east ground warning source binding/)
 const loweredInvert = await replay(saved())
 assert.equal(warningOf(loweredInvert).hydraulics!.terminalTailwaterUpperZMm,-1761)
 assert.equal(warningOf(loweredInvert).settings.downstreamWaterZMm,-1761)
 assert.deepEqual(warningOf(loweredInvert).hydraulics!.failures,['terminal-tailwater-submerges-outlet'])
 retainedEvidence(loweredInvert)
 writeFileSync(outletPath,outletBytes)

 const observation = JSON.parse(guardBytes)
 observation.guard.barCentresX.push(16892)
 observation.guard.sightSlotBarsX[1]=16892
 writeFileSync(guardPath,JSON.stringify(observation,null,2)+'\n')
 await assert.rejects(replay(current),/Stale east ground warning source binding/)
 const narrowedOpening = await replay(saved())
 assert.equal(warningOf(narrowedOpening).observation.optical.status,'occluded')
 assert.ok(warningOf(narrowedOpening).observation.optical.obstructionIds.includes('guard-bar-16892'))
 assert.deepEqual(warningOf(narrowedOpening).observation.geometry!.guard.adverseSlotXMm,[16853,16879])
 assert.deepEqual(warningOf(narrowedOpening).hydraulics,warningOf(control).hydraulics)
 retainedEvidence(narrowedOpening)
 writeFileSync(guardPath,guardBytes)

 // Synthetic trace identities only. The active source still has no site topology.
 const topologySource = JSON.parse(sourceBytes)
 topologySource.sharedDownstreamObjects=[]
 topologySource.receiverTopology={
   identities:[
     {id:'high-receiver',aliases:['south-receiver','receiver-a']},
     {id:'low-receiver',aliases:['north-receiver']},
     {id:'high-terminal',aliases:['south-destination','terminal-a']},
     {id:'low-terminal',aliases:['north-destination']},
     {id:'high-domain',aliases:['surcharge-a']},
     {id:'low-domain',aliases:['surcharge-b']},
   ],
   high:{path:['south-receiver'],terminal:'south-destination',backwaterDomain:'surcharge-a'},
   low:{path:['north-receiver'],terminal:'north-destination',backwaterDomain:'surcharge-b'},
 }
 const writeTopology = () => writeFileSync(sourcePath,JSON.stringify(topologySource,null,2)+'\n')
 writeTopology()
 await assert.rejects(replay(current),/Stale east ground warning source binding/)
 const distinct = saved()
 const separate = await replay(distinct)
 assert.equal(warningOf(separate).downstream.independence,'withheld')
 assert.deepEqual(warningOf(separate).downstream.receiverTopology!.sharedObjectIds,[])
 retainedEvidence(separate)
 const low = topologySource.receiverTopology.low
 for (const [change, expected] of [
   [{path:[' Receiver-A ',null]},'SHARED_DOWNSTREAM_ROUTE_COMPONENT'],
   [{terminal:'Terminal-A'},'SHARED_DOWNSTREAM_TERMINAL'],
   [{backwaterDomain:'surcharge-a'},'SHARED_DOWNSTREAM_BACKWATER_DOMAIN'],
 ] as const) {
   topologySource.receiverTopology.low={...low,...change}
   writeTopology()
   await assert.rejects(replay(distinct),/Stale east ground warning source binding/)
   const common = await replay(saved())
   assert.equal(warningOf(common).downstream.independence,'rejected')
   assert.ok(common.coordinationDiagnostics.some(row=>row.code===expected))
   retainedEvidence(common)
 }
 console.log('PASS: actual compiler source mutation preserves unrelated evidence and withdraws saved divider, invert, tailwater, sight opening and shared receiver comparisons')
} finally {writeFileSync(sourcePath,sourceBytes);writeFileSync(outletPath,outletBytes);writeFileSync(guardPath,guardBytes)}
`;
