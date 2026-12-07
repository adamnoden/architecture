import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root=resolve(process.argv[2]??process.cwd())
const cfg=JSON.parse(readFileSync(new URL('./principal-foul-e01-fixture.json',import.meta.url),'utf8'))
assert.equal(cfg.schema,'had-principal-foul-e01-witness/1')
const load=(source)=>{
  const data=readFileSync(resolve(root,source.path))
  const actual=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')
  assert.equal(actual,source.blob,'Stale source; reassess exact reference, do not reuse the verdict: '+source.path)
  return JSON.parse(data)
}
const h=load(cfg.sources.occupied), m=load(cfg.sources.foul), i=load(cfg.sources.upperStrainerContrast)
const box=([x,y,w,d])=>[x,y,x+w,y+d]
const had=h.model, service=had.architecturalServices
const R=service.eastWaterJoin.operatorEntry.retainedBodyRadius
assert.equal(R,300)
assert.deepEqual([had.sections.groundFFL,had.sections.firstFFL,had.sections.firstFloorRC.bottom,had.sections.firstFloorRC.top],[0,3450,3170,3370])
const assembly=m.eastBranchDepth.selectedConditionalCollector
const joint=service.eastFoulExit.path[0]
assert.deepEqual(joint,assembly.principalFeed.at(-1))
assert.equal(joint[2],assembly.commonStackEntryCentre)
assert.deepEqual(had.servicesInterface.eastFoulExit,service.eastFoulExit)
const {maxInstalledLocalEnvelope,maxTurnAlongEachTangent}=assembly.compatibilityRequirements
const optimisticHandOffset=Math.hypot(maxInstalledLocalEnvelope/2,maxTurnAlongEachTangent)
const Reach=cfg.operatingComparison.maximumPlanReachFromBodyReferenceMm
assert.equal(Reach,cfg.controls.ordinaryReachMm)
const zone=box(service.eastWaterJoin.plantDryRoom)
const riser=box(service.plant.riserGross)
const waterStock=box(had.groundFurniture['plant-water-reserve'])
const bufferStation=box(service.plant.primaryBuffer.station)
const roundBody=box(had.groundFurniture['plant-primary-buffer-round-bounding600'])
const bufferedCentre=[(roundBody[0]+roundBody[2])/2,(roundBody[1]+roundBody[3])/2]
const bufferedRadius=service.plant.primaryBuffer.completeRoundBodyMaximumDiameter/2
assert.ok(riser[0]<joint[0]&&joint[0]<riser[2]&&riser[1]<joint[1]&&joint[1]<riser[3])
assert.equal(roundBody[2]-roundBody[0],2*bufferedRadius)
assert.deepEqual(bufferedCentre,service.plant.primaryBuffer.replacementCentrePath[0])

const wall=(id)=>had.groundWalls.find(q=>q.id===id)
assert.equal(zone[0],wall('service-spine').finishedFaces[1])
assert.equal(zone[3],wall('plant-north').finishedFaces[0])
const southPlanWidth=riser[1]-waterStock[3]
const northPlanWidth=zone[3]-riser[3]
const eastPlanWidth=bufferStation[0]-riser[2]
const westAtJoint=wall('service-spine').holes.every(([g0,g1])=>joint[1]<g0 || joint[1]>g1)
assert.ok(westAtJoint,'The no-west-opening premise has changed')

const rectDistance=([x,y],[a,b,c,d])=>Math.hypot(Math.max(a-x,x-c,0),Math.max(b-y,y-d,0))
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
const pickDistances=(kind)=>[
  ['closedRiser',p=>rectDistance(p,riser)],
  ['waterStockReservation',p=>rectDistance(p,waterStock)],
  ...(kind==='omitBuffer'?[]:[kind==='circularBody'
    ? ['completeBufferBody',p=>Math.max(0,dist(p,bufferedCentre)-bufferedRadius)]
    : ['fullBufferStation',p=>rectDistance(p,bufferStation)]])
]
const dryBodyCentres=[zone[0]+R,zone[1]+R,zone[2]-R,zone[3]-R]
const inside=([x,y],[a,b,c,d])=>x>=a&&x<=c&&y>=b&&y<=d
function admits(p,distances,maxReach){
  return inside(p,dryBodyCentres)&&dist(p,joint)<=maxReach&&distances.every(([,get])=>get(p)>=R)
}

// Exhaustively covers the rectangle around the reach disc intersected with the eroded dry room.
// For each cell centre, its half-diagonal bounds the change in every 1-Lipschitz distance.
// Only a whole-cell impossibility certificate prunes it; undecided small cells remain HELD.
function certify(kind,maxReach,minBox=cfg.controls.certifierMinimumBoxSizeMm){
  const ob=pickDistances(kind)
  const [x,y]=joint
  const [a,b,c,d]=dryBodyCentres
  const cells=[[Math.max(a,x-maxReach),Math.max(b,y-maxReach),Math.min(c,x+maxReach),Math.min(d,y+maxReach)]]
  const eliminated={}
  let visited=0,undecided=0
  const mark=(k)=>{eliminated[k]=(eliminated[k]??0)+1}
  while(cells.length){
    const [x0,y0,x1,y1]=cells.pop()
    if(x0>x1||y0>y1){mark('outside dry room');continue}
    visited++
    const p=[(x0+x1)/2,(y0+y1)/2], err=Math.hypot(x1-x0,y1-y0)/2
    if(dist(p,joint)-err>maxReach+1e-9){mark('too far');continue}
    const cannot=ob.find(([,fn])=>fn(p)+err < R-1e-9)
    if(cannot){mark(cannot[0]);continue}
    if(admits(p,ob,maxReach)) return {status:'plan-stance-found-only',visited,p,reachMm:dist(p,joint),eliminated}
    if(Math.max(x1-x0,y1-y0)<minBox){undecided++;continue}
    if(x1-x0>y1-y0)cells.push([x0,y0,p[0],y1],[p[0],y0,x1,y1])
    else cells.push([x0,y0,x1,p[1]],[x0,p[1],x1,y1])
  }
  return {status:undecided?'held-undecided-cells':'no-direct-dry-stance',visited,undecided,eliminated}
}
const baseline=certify('fullStation',Reach)
assert.equal(baseline.status,'no-direct-dry-stance')
const retainedStationSensitivity=certify('fullStation',cfg.controls.sensitivityStationReachMm)
const circularBodySensitivity=certify('circularBody',cfg.controls.sensitivityCircularReachMm)
assert.equal(retainedStationSensitivity.status,'no-direct-dry-stance')
assert.equal(circularBodySensitivity.status,'no-direct-dry-stance')
assert.ok(Reach+optimisticHandOffset<cfg.controls.sensitivityCircularReachMm)
const counter=cfg.controls.improperBufferOmissionWitnessXY
assert.ok(admits(counter,pickDistances('omitBuffer'),Reach))
assert.ok(!admits(counter,pickDistances('fullStation'),Reach))
assert.equal(rectDistance(counter,bufferStation),0,'Adverse omission witness must be inside the reserved station')

const aperture=i.joinedTrial.access.aperture
const [dy,dz]=cfg.controls.adverseReservedLowerFaceHalfExtentsMm
const upperBorrowAdverse={apertureY:[aperture.y,aperture.y+aperture.widthY],apertureZ:[aperture.z,aperture.z+aperture.height],
   lowerY:[joint[1]-dy,joint[1]+dy],lowerZ:[joint[2]-dz,joint[2]+dz]}
const lowerToUpperClear=upperBorrowAdverse.apertureZ[0]-upperBorrowAdverse.lowerZ[1]
assert.ok(lowerToUpperClear>0)
assert.ok(upperBorrowAdverse.apertureY[1]<upperBorrowAdverse.lowerY[0])
const contactApprox=[waterStock[2]+Math.sqrt(R*R-(bufferStation[1]-R-waterStock[3])**2)+0.01,bufferStation[1]-R-0.01]
// Deliberately near a double tangency: this does not provide working margin.
assert.ok(admits(contactApprox,pickDistances('fullStation'),dist(contactApprox,joint)+1e-6))
const seed=cfg.controls.nextDryStationBodySeedXY, target=cfg.controls.nextSeparateFaceTargetXY
assert.ok(inside(seed,dryBodyCentres))
const seedRetainedPlanMargins=pickDistances('fullStation').map(([id,f])=>[id,f(seed)-R])
assert.ok(seedRetainedPlanMargins.every(([,gap])=>gap>0))
assert.ok(dist(seed,joint)>Reach&&dist(seed,target)<Reach)
const separateFaceStationSeed={bodyXY:seed,absentProposedFaceXY:target,
  bodyToExistingJointMm:dist(seed,joint),bodyToAbsentFaceMm:dist(seed,target),seedRetainedPlanMargins,
  localDryWorkingSequenceProven:false,adopted:false,
  boundary:'Plan seed only. No joint/face/slab/equipment moved or sourced here. Full approach, deployed support and capture, headroom and reach stay held.'}
const result={
  schema:cfg.schema,sourceMain:cfg.sourceMain,sources:cfg.sources,
  mm:{joint,zone,riser,waterStock,bufferStation,roundBody,
    unchangedDownstream:service.eastFoulExit.path,
    clearPlanStrips:{south:southPlanWidth,north:northPlanWidth,east:eastPlanWidth,westNoSourceOpeningAtJoint:westAtJoint},
    rBody:R,nominalPlanReach:Reach,optimisticLegacyHardwareOffset:optimisticHandOffset,
    lowerToUpperClear},
  cases:{
    baseline,
    retainedStationReach850:retainedStationSensitivity,
    roundBodyReach825:circularBodySensitivity,
    omittedBufferControl:{witness:counter,reach:dist(counter,joint),intersectsRetainedStation:true,validForDesign:false},
    borrowedUpperFace:{...upperBorrowAdverse,accepted:false,verdict:'incompatible-Y-and-Z'},
    southeastNearTangentReference:{centre:contactApprox,reach:dist(contactApprox,joint),operationAccepted:false},
    separateFaceStationSeed
  },
  phases:[
    {id:'approach-and-direct-stance',verdict:'rejected',why:'No R300 dry body centre within 600 mm in plan over the entire planar search, including any South/SE or offset stance.'},
    {id:'open-authenticated-lower-face',verdict:'held',why:'No source realised E-01 lower face and first-release; the upper IAS strainer face is elsewhere in Y and Z.'},
    {id:'retain-both-pipe-ends-support-and-capture',verdict:'held',why:'Actual spool/connector/disengagement, supported state, anchor/capture/load and grip state at E-01 unbound; the old E-02 remote collector spool is a different service event.'},
    {id:'full-withdrawal-restow-and-return',verdict:'rejected-as-joined-comparison',why:'Required accessible opening and dry crew support/reinstatement path not established; first stance already fails.'}
  ],
  independentHolds:['Upper +3475/+3443.75 branch vs +3450 first floor is a separate section; this comparison did not exercise it.',
    'Enclosed source-drop alternative not exercised or adopted.',
    'No structural, hydraulic, hardware, physical, aesthetic or capacity acceptance. Both rear-east openings and the east exterior route stay unchanged.']
}
console.log(JSON.stringify(result,null,2))
