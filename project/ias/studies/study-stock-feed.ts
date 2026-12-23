import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import {checkStudyLightingSegment} from '../../../compiler/reference-house/test-support/study-lighting-segment.js'
import {readStudyLightingSection} from './study-lighting-occupied-section.js'
import {drawFeed} from './study-stock-feed-plate.js'

type Source=ReturnType<typeof readStudyLightingSection>
const method='ias-study-continuous-stock-feed/1'

// Straight cylinder tangent to a downward quarter-circle in YZ. The reference
// point divides its length into trailing and leading parts. Neither registration
// nor the assumed isotropic inflation is an authored cap-to-cable interface.
export function noseSweep(y:number,z:number,R:number,r:number,L:number,trailing:number,error:number) {
 assert.ok([y,z,R,r,L,trailing,error].every(Number.isFinite) && R>r && r>0 && L>0 && trailing>=0 && trailing<=L && error>=0)
 // Y = y - R sin(a) - u cos(a) ± r sin(a)
 // Z = z - R + R cos(a) - u sin(a) ± r cos(a), -trailing <= u <= L-trailing.
 // Take extrema over 0..pi/2, including stationary points between ends.
 return {trailing, y:[y-Math.hypot(R+r,L-trailing)-error,y+trailing+error],
  z:[z-R-(L-trailing)-error,z-R+Math.hypot(R+r,trailing)+error]}
}

export function studyStockFeed(source:Source,standOff=6) {
 const {basis,circuit,components,bellmouth,assembly,lighting}=source
 const design=components.circuitDesign,q=design.installation,R=design.bendRadiusMm
 const {section:s,existingFeed}=checkStudyLightingSegment(circuit,design,bellmouth)
 const [x,z]=s.axisXZMm,[sx,sz]=s.socketAxisXZMm,[face,hall]=s.finishedFacesYMm
 const [core]=s.coreFacesYMm
 const renewal=circuit.consumedCableRenewal
 assert.ok(Number.isFinite(standOff)&&standOff>=0&&standOff<R)
 assert.equal(renewal.newInstalledIntermediateJoints,0)
 assert.equal(renewal.retiredCableRecoveryRequired,false)
 const feed=circuit.feeders.find(f=>f.way===s.way)!
 const socket=circuit.feeders.find(f=>f.way===design.socket.way)!
 assert.ok(circuit.installation.sourceSupported)
 const guide=circuit.installation.guides.find(g=>g.way===s.way&&g.wallId===s.wallId)!
 const neighbour=circuit.installation.guides.find(g=>g.way===socket.way&&g.wallId===s.wallId)!
 assert.deepEqual(guide.capEnvelopeMm,[q.capOuterMm,q.capLengthMm])
 assert.equal(guide.fullWallLengthMm,hall-face)
 assert.equal(guide.sleeveClearMm,s.sleeveClearMm)
 assert.equal(feed.radiusMm,R)
 const wall=assembly.walls.find(w=>w.id==='north-door')!
 const faces=wall.pieces.filter(p=>p.faceBox[0]<=x&&x<=p.faceBox[2]&&p.faceBox[1]<=z&&z<=p.faceBox[3])
 assert.equal(faces.length,1)
 const panel=faces[0],drawing=assembly.releaseDrawing
 assert.ok(drawing&&assembly.face==='oak'&&wall.fixedMm===face&&drawing.retainedFinishDatumMm===core-face)
 assert.ok(!lighting.localHomeRunWallDisposition.some(p=>p.id===panel.id))
 const motion=drawing.faces.find(p=>p.faceId===panel.id)!
 const layers=drawing.normalLayers.map(l=>({role:l.role,y:[core-l.toMm,core-l.fromMm]}))
 const box=(a:readonly number[])=>[panel.faceBox[0],core-a[2],a[1],panel.faceBox[2],core-a[0],a[3]]
 const parked=box(motion.installedNormalZMm),lifted=box(motion.liftedNormalZMm),drawn=box(motion.drawnNormalZMm)
 const lift=lifted[5]-parked[5]
 const lower=lighting.construction.localHomeRunComparison
 const envelope=lighting.localHomeRunWallDisposition.map(p=>p.remainingDecorativeFacesMm)
 const allowance=q.guideEccentricityMm+q.guideRadialClearanceMm
 const cap=q.capOuterMm/2,L=q.capLengthMm,stock=feed.cable.diameterMm/2+allowance
 const clear=Math.min(guide.sleeveClearMm,guide.mouthClearMm)/2
 const y=face-standOff
 const cases=[0,L/2,L].map(back=>{
  const sweep=noseSweep(y,z,R,cap,L,back,allowance)
  return {...sweep,finishReserve:face-sweep.y[1],straightCaptureY:[y-(L-back)-allowance,sweep.y[1]]}
 })
 const platform=circuit.installation.upperFoot
 const body=[platform[0],platform[1],0,platform[2],platform[3],q.platformDeckMm+q.standingBodyHeightMm]
 const fixture=circuit.applianceLead.nominalFixedVolumes.find(v=>v.id.endsWith('/complete-Type80-appliance-envelope'))!.xyzxyzMm
 const overlap=[0,1,2].map(k=>Math.min(body[k+3],fixture[k+3])-Math.max(body[k],fixture[k]))
 const shoulder=[...q.upperOperatorXYMm,q.upperShoulderMm]
 const reach=(a:number,b:number)=>q.reachMm-Math.hypot(x-shoulder[0],a-shoulder[1],b-shoulder[2])
 const socketR=neighbour.sleeveOuterMm/2
 assert.ok(parked[0]<sx&&sx<parked[3]&&sz>lifted[5]&&drawn[1]<face&&face<lifted[1])
 // Translating the existing local dressing grip is a negative control only.
 const grip=circuit.installation.firstLightingOperation.hands.find(h=>h.id==='upper-0/fingers')!
 const gripRear=grip.boxMm[1]+grip.boxMm[4]-grip.contactMm[1]
 const reachSquared=q.reachMm**2-(x-shoulder[0])**2-(z-shoulder[2])**2
 assert.ok(reachSquared>=0)
 const earliestReachY=shoulder[1]+Math.sqrt(reachSquared)
 const result={
  method,standOff,circuitDigest:circuit.designDigest,roomDigest:basis.source.roomKitCaseDigest,
  continuity:{way:feed.way,from:s.sourceInterfaceMm,to:s.studySideEntryMm,box:s.studySourceBoxMm,renewal,
   stock:circuit.installation.rawStock.find(row=>row.way===feed.way),installedPlanTangent:s.studyTangentYMm,
   installedStraightMouthReserve:existingFeed.straightMouthBendReserveMm},
  wall:{face,hall,core:s.coreFacesYMm,axis:[x,z],socket:[sx,sz],layers,panelId:panel.id,parked,lifted,drawn,
   finishResidual:parked[1]-face,lowerBay:lower.bayPlanMm,lowerTop:lower.finishTopZMm,retainedLowerFaces:envelope,
   serviceFrontIndices:q.releasedFrontIndices,clearAboveLowerBay:z-lower.finishTopZMm,
   cutIfLiftOverSleeve:[guide.sleeveOuterMm,guide.sleeveOuterMm+lift],
   socketSleeveRadius:socketR,installedSocketEdge:sz-parked[5]-socketR,liftedSocketEdge:sz-lifted[5]-socketR,
   liftedBareSocketEdge:sz-lifted[5]-socket.cable.diameterMm/2-socket.chordErrorMm,
   firstRest:drawing.firstRestPosition},
  feed:{guide,stock,allowance,cap,L,R,stockMouthSpare:clear-stock,capMouthSpare:clear-cap-allowance,
   localTipSpare:standOff-cap-allowance,stockTurnSpare:standOff-stock,tangent:[x,y,z],end:[x,y-R,z-R],cases,
   socketSleeveXGap:Math.abs(sx-x)-socketR-cap-allowance,
   hallTangent:s.northTangentYMm,hallStraight:s.northTangentYMm-hall,hallAfterCap:s.northTangentYMm-hall-L},
  access:{shoulder,gripRear,gripAtTangentSpare:standOff-gripRear,leadingPointSpare:reach(y-L,z),
   earliestReachY,extraStraightToReach:y-L-earliestReachY,reach:q.reachMm,mouthSpare:reach(face,z),tangentSpare:reach(y,z),turnEndSpare:reach(y-R,z-R),
   body,fixture,overlap,platformConflict:overlap.every(v=>v>0)},
  holds:['continuous installed plan route to temporary downward turn and back','local face, rail and seal openings',
   'stationary fitted socket and retained tails','actual nose registration and guide','hall presentation and independent rests',
   'supported feed, hands, tooling and forming sweeps','closure, supports, electrical tests and seal reinstatement'],
  status:'held',minimumWholeClearanceMm:null,unsupportedStateCount:null,installationQualified:false,
 }
 return {...result,digest:sha256SemanticFingerprint({result,source:basis.source,assembly:assembly.source,design,feed,socket,grip,
  circuit:circuit.designDigest,installation:circuit.installation.designDigest,lining:bellmouth})}
}
export type FeedResult=ReturnType<typeof studyStockFeed>
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const r=studyStockFeed(readStudyLightingSection())
 for(const [ext,data] of [['json',JSON.stringify(r,null,2)+'\n'],['svg',drawFeed(r)]]){
  const p='project/ias/studies/study-stock-feed.'+ext
  if(process.argv.includes('--write'))writeFileSync(p,data)
  else assert.equal(readFileSync(p,'utf8'),data,'stale '+p)
 }
 console.log(r.digest,r.status)
}
