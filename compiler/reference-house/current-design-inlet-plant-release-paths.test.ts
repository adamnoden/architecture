import assert from 'node:assert/strict'
import test from 'node:test'
import {plantIncidentReleasePaths,type PlantIsolationComparison} from './current-design/inlet-plant-release-paths.js'
import {readCurrentDesignResolution} from './current-design/resolve.js'
import {readInletSourceEnvelopeCase,runInletSourceEnvelopeCase} from './current-design/inlet-source-envelope.js'
import {inletSplitPlantBranch} from './current-design/inlet-split-plant-branch.js'
const resolution=readCurrentDesignResolution(),request=readInletSourceEnvelopeCase(resolution),base=runInletSourceEnvelopeCase(resolution,request.sourceEnvelope)
const branch=base.joinedDirection.room.indoorRoutes.splitStationComparison.branchDevelopment.comparison!,review=plantIncidentReleasePaths(branch.incidentStations.stations)
function feeds(mode:string,cut:string,arm:string){
  const s=review.stations.findIndex(n=>n.role===cut),a=review.stations[s].incidentArms.indexOf(arm)
  assert.notEqual(a,-1)
  return review.cases.find(c=>c.id===mode)!.possibleFeedsByStationArm[s][a]
}
test('each severed tee arm sees its own physical feed, not the union on an intact pipe',()=>{
  assert.equal(review.stations.find(s=>s.role==='common-outlet-tee')!.incidentOperation,'total-three-arm-separation-no-retained-fitting')
  assert.equal(review.partialSocketOrRetainedTeeLeakModelled,false)
  assert.equal(review.stations.find(s=>s.role==='store-factory-port')!.coordinateBasis,'unqualified-proposed-factory-port-not-measured-or-manufacturer-admitted')
  const bends=review.stations.filter(s=>s.role.startsWith('store-terminal/vertex-'))
  assert.ok(bends.length>0);assert.ok(bends.every(s=>s.coordinateBasis==='virtual-design-tangent-intersection-not-on-the-formed-bend'&&s.kind==='formed-tube-wall-cut-not-invented-joint'))
  assert.equal(review.formedBendCutCoordinatesQualified,false)
  assert.throws(()=>plantIncidentReleasePaths(branch.incidentStations.stations.map(s=>s.role===bends[0].role?{...s,kind:'separating-interface'}:s)),/inventory/)
  assert.deepEqual(feeds('ordinary-service','common-outlet-tee','valve-upper-face'),['incoming-branch'])
  assert.deepEqual(feeds('ordinary-service','common-outlet-tee','store-high-split'),['store-side'])
  assert.deepEqual(feeds('ordinary-service','common-outlet-tee','cold-tree-interface'),['upper-cold-tree'])
  assert.deepEqual(feeds('ordinary-service','store-high-split','common-outlet-tee'),['incoming-branch','upper-cold-tree'])
  assert.deepEqual(feeds('ordinary-service','store-high-split','store-low-split'),['store-side'])
})
test('one parted tee socket connects the two retained arms but never backfeeds the detached end',()=>{
  assert.equal(review.singlePartedTeeSocketTopology.stationId,review.stations.find(s=>s.role==='common-outlet-tee')!.id)
  assert.equal(review.singlePartedTeeSocketTopology.physicalSocketLocationsQualified,false)
  const parts=(mode:string)=>review.cases.find(c=>c.id===mode)!.singlePartedTeeSockets
  const ends=(mode:string,arm:string)=>{
    const p=parts(mode).find(p=>p.detachedArm===arm)!
    assert.ok(p&&p.retainedTeeArms.length===2&&!p.retainedTeeArms.includes(p.detachedArm))
    return [p.detachedEndPossibleFeeds,p.retainedTeeEndPossibleFeeds]
  }
  assert.deepEqual(ends('ordinary-service','valve-upper-face'),[['incoming-branch'],['store-side','upper-cold-tree']])
  assert.deepEqual(ends('ordinary-service','store-high-split'),[['store-side'],['incoming-branch','upper-cold-tree']])
  assert.deepEqual(ends('ordinary-service','cold-tree-interface'),[['upper-cold-tree'],['incoming-branch','store-side']])
  assert.deepEqual(ends('both-cuts-charged-downstream','valve-upper-face'),[[],['store-side','upper-cold-tree']])
  assert.deepEqual(ends('both-cuts-charged-downstream','store-high-split'),[['store-side'],['upper-cold-tree']])
  assert.deepEqual(ends('both-cuts-store-drained-tree-unproved','store-high-split'),[[],['upper-cold-tree']])
  assert.deepEqual(parts('both-unknown'),parts('ordinary-service'))
  for(const c of review.cases) for(const part of c.singlePartedTeeSockets)
    assert.ok(part.detachedEndPossibleFeeds.every(feed=>!part.retainedTeeEndPossibleFeeds.includes(feed)))
  assert.ok(parts('cold-maintenance-verified-boundaries').every(p=>!p.detachedEndPossibleFeeds.length&&!p.retainedTeeEndPossibleFeeds.length))
  assert.equal(review.actualReleaseRateLmin,null);assert.equal(review.actualDrainableLitres,null)
  assert.equal(review.workAuthorised,false);assert.equal(review.installedQualification,false)
})
test('shut seat, actual lower/upper flange and verified energy removal are separate',()=>{
  assert.deepEqual(feeds('indoor-only','valve-lower-face','source-inner-cut'),['incoming-branch'])
  assert.deepEqual(feeds('indoor-only','valve-lower-face','valve-upper-face'),[])
  assert.deepEqual(feeds('indoor-only','valve-upper-face','common-outlet-tee'),['store-side','upper-cold-tree'])
  assert.deepEqual(feeds('lodge-only','source-inner-cut','valve-lower-face'),['store-side','upper-cold-tree'])
  assert.deepEqual(feeds('both-cuts-charged-downstream','store-high-split','common-outlet-tee'),['upper-cold-tree'])
  assert.deepEqual(feeds('both-cuts-store-drained-tree-unproved','store-high-split','store-low-split'),[])
  assert.deepEqual(feeds('both-cuts-store-drained-tree-unproved','store-high-split','common-outlet-tee'),['upper-cold-tree'])
  assert.deepEqual(feeds('lodge-failed-open-indoor-shut','valve-lower-face','source-inner-cut'),['incoming-branch'])
  assert.deepEqual(review.cases.find(c=>c.id==='both-unknown')!.possibleFeedsByStationArm,review.cases[0].possibleFeedsByStationArm)
  assert.ok(review.cases.find(c=>c.id==='cold-maintenance-verified-boundaries')!.possibleFeedsByStationArm.flat(2).length===0)
  assert.equal(review.actualReleaseRateLmin,null);assert.equal(review.workAuthorised,false)
  assert.ok(review.unchangedObligations.includes('trapped-water-in-each-opened-leg'))
})
test('computed cut identities move with the branch; a broken topology or unknown fabricated energy state is rejected',()=>{
  const input=structuredClone(branch.resolvedInput)
  const q=input.choice,shift=(p:readonly number[],dx:number,dy=0)=>[p[0]+dx,p[1]+dy,p[2]] as const
  q.storeFixedPathMm=q.storeFixedPathMm.map((p,k)=>shift(p,k?-40:0,k===2?-25:0))
  q.storeRemovableDropMm=q.storeRemovableDropMm.map((p,k)=>shift(p,-40,k===0?-25:0))
  q.storeTerminalMm=q.storeTerminalMm.map((p,k)=>shift(p,k<2?-40:0))
  const moved=inletSplitPlantBranch(input),high=(r:typeof review)=>r.stations.find(s=>s.role==='store-high-split')!
  assert.deepEqual(high(plantIncidentReleasePaths(moved.incidentStations.stations)).localPointMm,shift(high(review).localPointMm,-40,-25))
  assert.equal(high(plantIncidentReleasePaths(moved.incidentStations.stations)).id,high(review).id);assert.deepEqual(plantIncidentReleasePaths(moved.incidentStations.stations).cases,review.cases)
  assert.deepEqual(moved.choice.coldTreeInterfaceMm,branch.choice.coldTreeInterfaceMm)
  assert.throws(()=>plantIncidentReleasePaths(review.stations.slice(1)),/inventory/)
  assert.throws(()=>plantIncidentReleasePaths(review.stations,{forged:{lodge:'open',indoor:'open',tree:'possible',store:'closed-valve-means-drained'} as unknown as PlantIsolationComparison}),/boundary/)
})
test('fitted frame edit moves the actual incident station through saved compilation, browser API and CLI; unrelated fixtures stay put',async()=>{
  const {execFileSync}=await import('node:child_process')
  const {readGeorgianDesignSnapshot}=await import('./current-design/georgian-source.js')
  const {readEngineeringDocument,compileEngineeringDocument}=await import('./current-design/engineering-document.js')
  const {beginEngineeringEdit,applyEngineeringEdit,engineeringBase,engineeringTicket,replayEngineeringEdit,editablePlantRoomId}=await import('./current-design/engineering-edit.js')
  const {runEditorEngineeringRequest}=await import('../../project/ade/browser-editor/engineering-api.js')
  const start=await readEngineeringDocument(readGeorgianDesignSnapshot()),doc={...start,stages:{roofPitch:start.stages.roofPitch,inletSourceEnvelope:{...request.sourceEnvelope.settings,splitPlantRoom:request.sourceEnvelope.splitPlantRoom}}}
  const state=beginEngineeringEdit(doc,'plant-cold-isolation'),old=await compileEngineeringDocument(doc)
  const applied=applyEngineeringEdit(state,{schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(state),operation:{kind:'set-plant-room-field',assemblyId:editablePlantRoomId,inputId:'fittedFrame.clearWidthMm',value:1000}})
  if(applied.status!=='applied')throw Error('Expected fitted frame edit to apply: '+JSON.stringify(applied))
  const next=await compileEngineeringDocument(applied.state.document),view=next.engineering.plantColdIsolationReview!
  const point=(v:typeof view,role:string)=>v.stations.find(s=>s.role===role)!.localPointMm
  assert.notDeepEqual(point(view,'source-inner-cut'),point(old.engineering.plantColdIsolationReview!,'source-inner-cut'))
  assert.deepEqual(point(view,'store-factory-port'),point(old.engineering.plantColdIsolationReview!,'store-factory-port'))
  assert.deepEqual(view.cases,old.engineering.plantColdIsolationReview!.cases)
  assert.deepEqual(next.engineering.roofPitch,old.engineering.roofPitch)
  assert.deepEqual(next.engineering.inletSourceEnvelope!.bound,old.engineering.inletSourceEnvelope!.bound)
  const api=await runEditorEngineeringRequest({ticket:engineeringTicket(applied.state,'paths')})
  const cli=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--bundle','-'],{input:JSON.stringify(applied.state.document),encoding:'utf8',maxBuffer:32*1024*1024}))
  assert.deepEqual(api.plantColdIsolationReview,view);assert.deepEqual(cli.engineering.plantColdIsolationReview,view)
  const undone=replayEngineeringEdit(applied.state,engineeringBase(applied.state),'undo')
  if(undone.status!=='applied')throw Error('Expected reversible room edit')
  assert.deepEqual(undone.state.document,doc)
  const omitted=await compileEngineeringDocument({...doc,stages:{roofPitch:doc.stages.roofPitch}})
  assert.equal(omitted.engineering.plantColdIsolationReview,undefined)
})
