import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.ts'
import {readMechanicalSource,compileMechanical} from './court-east-mechanical.mjs'
import {compileAnchorCage,anchorCageSourceIdentity} from '../../../compiler/reference-house/structural-court-east-anchor-cage.ts'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const box=(r,z)=>[r[0],r[1],z[0],r[2],r[3],z[1]]
const memberBox=(g)=>{
 if(g.axis==='y')return [g.datum-g.width/2,g.extent[0],g.z[0],g.datum+g.width/2,g.extent[1],g.z[1]]
 if(g.axis==='x')return [g.extent[0],g.datum-g.width/2,g.z[0],g.extent[1],g.datum+g.width/2,g.z[1]]
 throw Error('Unsupported current girder orientation')
}
/** The accepted prior local comparison and actual native identities are distinct from this new trial. */
export function readAnchorCageSource(){
 const native=readMechanicalSource(),mechanicalInput=read('court-east-mechanical-inputs.json'),mechanical=read('court-east-mechanical-replay.json'),joined=read('court-east-joined-base-replay.json')
 const reproduced=compileMechanical(native,mechanicalInput)
 if(digest(reproduced)!==digest(mechanical))throw Error('Stale prior mechanical comparison')
 const p=native.prior,s=p.source,receiver=p.checks.receiver,grid=read('current-house-grid.json')
 const p30=grid.heads.find(h=>h.id==='P30'),p37=grid.heads.find(h=>h.id==='P37'),p31=grid.heads.find(h=>h.id==='P31'),p26=grid.heads.find(h=>h.id==='P26')
 if(!p30||!p37||!p31||!p26||!p.candidate.receiver.commonCapUnion||!receiver.monolithicUnionRequired||!receiver.shiftedCrossBeam||!receiver.shiftedCourtGirder||digest(p.source.lower.heads)!==digest(grid.heads))throw Error('Missing exact prior common receiver stock')
 const c=mechanical.checks,barRing=mechanical.checks.cageStock.barRing
 const r=mechanical.source.cageChallenge
 if(r.count!==8||r.diameter!==22||r.radius!==141||r.startAngleDeg!==22.5||barRing.length!==8)throw Error('Unknown historical starter-ring challenge')
 const oldControl=joined.receipts.find(x=>x.stage==='unrelated-source-unit'),upper=mechanical.receipts.find(x=>x.stage==='upperWeb')
 if(!oldControl||!upper)throw Error('Missing unrelated retained control')
 const capBoxes=[{id:'P30-cap',box:box(receiver.existingP30Rect,p30.capZ)},{id:'P37-cap',box:box(receiver.proposedHeadRect,p37.capZ)}]
 const shifted=receiver.shiftedCrossBeam
 const concreteBoxes=[...capBoxes,{id:'court-NE',box:box(receiver.crossBeamPlan,shifted.z)},{id:'court-E',box:memberBox(receiver.shiftedCourtGirder)},{id:'loggia-E',box:memberBox(grid.girders['loggia-E'])}]
 return {schema:'str-court-east-anchor-cage-source/1',nativeBasis:mechanical.source.basis,priorMechanicalIdentity:digest(mechanical),priorMechanicalRevision:mechanical.revision,priorJoinedIdentity:digest(joined),priorRestraintIdentity:digest(p),priorMechanicalMethodBytes:digest(readFileSync(new URL('court-east-mechanical.mjs',import.meta.url),'utf8')),
  caseScope:'source-bound comparison geometry only; common cap, shaft and receiver site strengths remain unaccepted; no historic action imported',
  axisXYMm:p.candidate.tie.axisXYMm,groundCeilingTrialMm:s.floor.groundCeilingMm,previousRodTopZMm:mechanicalInput.lower.stubTopZ,previousAnchor:{plateBoxXYZXYZMm:box(c.lowerCapture.plate,c.lowerCapture.plateZ),upperDuctBoxXYZXYZMm:box(c.groundCut.plan,c.groundCut.z),lowerDuctBoxXYZXYZMm:box(c.groundCut.lowerPlan,c.groundCut.lowerZ),lowerNutBoxXYZXYZMm:box(c.lowerCapture.nut,c.lowerCapture.nutZ),rodDiameterMm:mechanicalInput.upper.rodDiameter,rodZMm:c.lowerCapture.stubZ,oldPressure:c.anchorPressure,oldChord:c.chordSpace,oldIndependentFit:c.groundCut.independentSettingGeometry,oldMovement:c.movement},
  capBoxes,concreteBoxes,heads:[{id:'P30',xy:p30.xy,diameterMm:p30.shaftDiameter,capZMm:p30.capZ},{id:'P37',xy:p.candidate.receiver.headCentreXYMm,diameterMm:p37.shaftDiameter,capZMm:p37.capZ}],adjacentHeadIds:[p31.id,p26.id],previousCapUnionVolumeM3:receiver.capUnionVolumeM3,
  historicalRing:{...r,translatedPoints:barRing,scope:'historical straight comparator only; radius and shifted shaft cage not accepted actual installed stock'},
  ground:mechanical.source.ground,roomStock:native.roomStock,upperWebReceipt:upper,unrelatedGravityReceipt:oldControl,
  sourceHolds:['P37 shifted head/terminal geometry is a trial, not current approved foundation','actual new cap/grillage cage, soil resistance and shaft cut-off/length are not selected','historical R141 starter comparison is not current bent cage or actual action','source slab H12 four layers pitch100 do not locate actual phase']}
}
const readCandidate=()=>({...read('court-east-anchor-cage-inputs.json'),layout:read('court-east-anchor-cage-layout.json')})
export function replayAnchorCage(input=readCandidate(),previous){return compileAnchorCage(readAnchorCageSource(),input,previous)}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const source=readAnchorCageSource()
 if(process.argv.includes('--source-identity'))process.stdout.write(anchorCageSourceIdentity(source)+'\n')
 else {const result=compileAnchorCage(source,readCandidate()),bytes=JSON.stringify(result,null,2)+'\n',out=new URL('court-east-anchor-cage-replay.json',import.meta.url)
  if(process.argv.includes('--check')){if(readFileSync(out,'utf8')!==bytes)throw Error('Stale anchor cage replay')}
  else if(process.argv.includes('--write'))writeFileSync(out,bytes)
  else process.stdout.write(bytes)}
}
