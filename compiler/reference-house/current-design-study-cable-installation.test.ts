import assert from 'node:assert/strict'
import test from 'node:test'
import {betweenPaths,cableBowLength,cableEntryBow} from './current-design/assemblies/study-cable-installation.js'

test('inextensible local family closes by independent fine midpoint integration; smaller offset preserves gland straight',()=>{
 for(const [top,entry,run]of [[2915,200,115],[2875,250,90]]){
  const p=cableEntryBow(top!,entry!,run!,50,80)
  assert.equal(p.status,'closed')
  const H=p.heightMm!,R=p.radiusMm!,n=40000
  let integral=0
  for(let j=0;j<n;j++){const t=(j+.5)/n;integral+=Math.hypot(H,480*t*(1-t))/n}
  assert.ok(Math.abs(integral-H-(2-Math.PI/2)*(R-50))<1e-7)
  assert.ok(p.straightMm!>=36)
  assert.ok(Math.abs(p.closureMm!)<1e-8)
  assert.ok(R>=50&&R<54)
 }
 const tooFar=cableEntryBow(2875,250,90,50,100)
 assert.ok(tooFar.straightMm!<36)
})

test('radius and length recompute throughout seating; no bend or physical acceptance is inferred',()=>{
 let before=Infinity
 for(let D=80;D>=0;D-=2){const p=cableEntryBow(2875,250,90,50,D);assert.ok(p.radiusMm!<=before+1e-8);assert.ok(p.radiusMm!>=50-1e-8);before=p.radiusMm!}
 assert.equal(cableBowLength(2500,0),2500)
 assert.throws(()=>cableEntryBow(2875,250,40,50,80),/DOMAIN/)
 assert.throws(()=>cableEntryBow(2875,250,90,50,NaN),/DOMAIN/)
 assert.equal(cableEntryBow(2875,250,90,50,1500).status,'entry-run-too-short')
})

test('actual saved source computes both full-cut receiving poses, hand bounds and explicitly designed clear guides; adverse edits withdraw the witness',async()=>{
 const {readFileSync}=await import('node:fs')
 const {readEngineeringEditDocument}=await import('./current-design/engineering-edit.js')
 const {prepareCurrentDesignCompile}=await import('./current-design/compile.js')
 const {resolveCurrentDesign}=await import('./current-design/resolve.js')
 const {deriveStudyLighting,lightingBasis,readLightingComponents}=await import('./current-design/assemblies/study-lighting.js')
 const d=readEngineeringEditDocument(JSON.parse(readFileSync(new URL('../../project/ccr/studies/working-house-comparison.json',import.meta.url),'utf8')))
 const kit=await prepareCurrentDesignCompile(d.design).studyRoomKit({schema:'ias-study-room-kit-case/1',units:'mm',...d.stages.studyRoomKit!},d.stages.distributedFloor)
 const b=lightingBasis(resolveCurrentDesign(d.design),kit),c=readLightingComponents(),input={schema:'ias-study-lighting-case/1',units:'mm',...d.stages.studyLighting!}
 const run=(q=c)=>deriveStudyLighting(input,b,q),a=run(),ins=a.circuit.installation
 assert.ok(ins.sourceSupported)
 assert.deepEqual(ins.issues,[])
 assert.ok(ins.rawPoses.every(p=>!p.geometricFailure&&Math.abs(p.stockResidualMm)<.2))
 assert.ok(ins.rawPoses.every(p=>p.wallChecks.filter(w=>w.crossingObserved).length===3&&p.missingCrossings.length===0))
 assert.ok(ins.rawPoses.every(p=>p.minimumFurniture&&p.minimumFurniture.reserveMm>=5&&p.freeCUEndWorkingReserveMm>=5))
 assert.ok(ins.rawPoses.every(p=>p.furnitureChecks.some(v=>v.id==='service-emitter-guest-WC-E')&&p.furnitureChecks.some(v=>v.id==='service-utility-electricalStation'&&v.authority.includes('ceiling'))))
 assert.ok(ins.rawPoses.every(p=>p.pathMm.length<500&&p.drawingPathToleranceMm===1))
 assert.ok(ins.offsetFamily.every(r=>r.phases.every(p=>!('pathMm'in p))))
 assert.ok(ins.guides.every(g=>g.boreDiameterMm===20&&g.sleeveClearMm===16&&g.mouthClearMm===14&&g.capDiametralReserveMm===2&&!g.suppliedHardwareQualified))
 assert.ok(ins.handChecks.every(h=>h.reachMm<=600&&h.minimumFixed!.reserveMm>=5&&h.retainedLightingReserveMm>=5))
 const seat=ins.handChecks.find(h=>h.id==='east-seat-finger-sweep')!
 const independent=seat.boxMm[0]!-a.circuit.feeders[1]!.verticesMm.at(-2)![0]!-3.3-10-a.circuit.feeders[1]!.chordErrorMm
 assert.ok(Math.abs(independent-seat.retainedLightingReserveMm)<1e-7)
 const first=ins.firstLightingOperation
 assert.equal(first.necessaryLocalDressingGeometry,true)
 assert.equal(first.rawSiblingState,'whole-cut-raw-socket-park')
 assert.equal(first.phaseCount,81);assert.equal(first.contactCount,648)
 assert.ok(first.hands.every(h=>h.minimumReserveMm>=5&&h.maximumReachMm<=600))
 assert.ok(first.crew.every(h=>h.contained&&h.rawSiblingReserveMm>=5&&h.ceilingReserveMm>=5))
 const prefixSagitta=c.circuitDesign.installation.rawPark.prefixRadiusMm*(1-Math.cos(.5*Math.PI/180/2))
 assert.equal(first.rawSiblingErrorMm,ins.rawPoses[0]!.chordErrorMm)
 assert.ok(first.rawSiblingErrorMm>=prefixSagitta&&first.rawSiblingErrorMm<.01,'The prefix uses0.5degree steps; charge its actual curve bound plus the local bound')
 const grip=first.hands.find(h=>h.id==='lower-bend-fingers')!,feeder=a.circuit.feeders[1]!,entry=feeder.entryMm,top=feeder.verticesMm.at(-3)![2]!-50
 const bow=cableEntryBow(top,entry[2]!,feeder.verticesMm.at(-2)![0]!-entry[0]!,50,grip.offsetMm),centre=[feeder.verticesMm.at(-2)![0]!-bow.radiusMm!,entry[1]!,entry[2]!+bow.radiusMm!]
 assert.ok(Math.abs(Math.hypot(grip.contactMm[0]!-centre[0]!,grip.contactMm[2]!-centre[2]!)-bow.radiusMm!)<1e-8)
 assert.ok(grip.contactMm[0]!>entry[0]!+50,'Lighting lower contact is on its own bend, not the socket straight-tail proxy')
 assert.match(first.crewMode,/alternative stages/)
 assert.equal(ins.qualifications.wholeRawCutStagingQualified,false)
 assert.equal(ins.qualifications.physicalAcceptance,false)
 assert.equal(a.circuit.consumedCableRenewal.newCoilFeedAndFormAccessQualified,false)
 const edit=(v:Partial<typeof c.circuitDesign.installation>)=>{const q=structuredClone(c);q.circuitDesign={...q.circuitDesign,installation:{...q.circuitDesign.installation,...v}};return run(q)}
 for(const v of [{firstLighting:{...c.circuitDesign.installation.firstLighting,lowerPalmSide:'below' as const}},{firstLighting:{...c.circuitDesign.installation.firstLighting,lowOperatorXYMm:[1350,2750]}},{firstLighting:{...c.circuitDesign.installation.firstLighting,lowBodyHeightMm:3200}},{rawPark:{...c.circuitDesign.installation.rawPark,northTurnYMm:2880,returnYMm:2980}},{phaseStepMm:10},{roomwardMm:100},{carrierReleased:false},{releasedFrontIndices:[]},{capOuterMm:15},{glandBareClearRequirementMm:6},{rawCuEndLiftMm:0},{rawCuWorkOffsetXMm:0},{rawPark:{...c.circuitDesign.installation.rawPark,slackLoopRadiusMm:150}},{carrierParkXYXYMm:[1000,1500,1280,1760]},{rawPark:{...c.circuitDesign.installation.rawPark,laneScale:0}}]){
  const bad=edit(v)
  assert.ok(bad.circuit.installation.issues.length>0,JSON.stringify(v))
  assert.notEqual(bad.circuit.installation.designDigest,ins.designDigest)
  assert.deepEqual(bad.circuit.feeders,a.circuit.feeders)
  assert.deepEqual(bad.circuit.homeRuns,a.circuit.homeRuns)
  assert.deepEqual(bad.commonRoom,a.commonRoom)
  assert.deepEqual(bad.kitchen,a.kitchen)
 }
 const changed=structuredClone(c);changed.circuitDesign={...changed.circuitDesign,highLevelMm:changed.circuitDesign.highLevelMm+10}
 const raised=run(changed)
 assert.ok(raised.circuit.installation.sourceSupported)
 assert.notEqual(raised.circuit.installation.designDigest,ins.designDigest)
 assert.notEqual(raised.circuit.installation.rawStock[0]!.initialCutLengthMm,ins.rawStock[0]!.initialCutLengthMm)
 assert.deepEqual(raised.circuit.homeRuns,a.circuit.homeRuns)
 assert.deepEqual(raised.commonRoom,a.commonRoom)
 // The socket may use smaller stock than the lighting way. The temporary
 // storage envelope must fit each real cut, regardless of feeder ordering.
 const mixed=structuredClone(c);mixed.circuitDesign={...mixed.circuitDesign,socket:{...mixed.circuitDesign.socket,cable:'Pyrotenax2L1.5'}}
 const mixedControl=run(mixed)
 assert.deepEqual(mixedControl.circuit.feeders.map(f=>f.cable.diameterMm),[5.7,6.6])
 assert.ok(mixedControl.circuit.installation.sourceSupported)
 assert.equal(mixedControl.circuit.installation.coil.envelopeOK,true)
 for(const envelope of [{coilFootprintMm:496},{coilStackMm:106}]){
  const changed=structuredClone(mixed);changed.circuitDesign={...changed.circuitDesign,installation:{...changed.circuitDesign.installation,...envelope}}
  const bad=run(changed)
  assert.ok(bad.circuit.installation.sourceSupported)
  assert.equal(bad.circuit.installation.coil.envelopeOK,false)
  assert.ok(bad.circuit.installation.issues.includes('raw-coil-envelope'))
  assert.deepEqual(bad.circuit.feeders,mixedControl.circuit.feeders)
  assert.deepEqual(bad.circuit.homeRuns,mixedControl.circuit.homeRuns)
  assert.deepEqual(bad.commonRoom,mixedControl.commonRoom)
 }
 const tallerBasis=structuredClone(b);const radiator=tallerBasis.electrical.furnitureSolids.find(v=>v.id==='service-emitter-guest-WC-E')!;radiator.box[5]=3000
 const blockedRadiator=deriveStudyLighting(input,tallerBasis,c).circuit.installation
 assert.ok(blockedRadiator.sourceSupported&&blockedRadiator.rawPoses.some(p=>p.furnitureChecks.some(v=>v.id===radiator.id&&v.reserveMm<5)))
 const former=structuredClone(c);former.circuitDesign={...former.circuitDesign,spineYMm:2350}
 const formerBores=run(former).circuit.installation
 assert.ok(formerBores.sourceSupported&&formerBores.rawPoses.some(p=>p.furnitureChecks.some(v=>v.id==='service-utility-electricalStation'&&v.reserveMm<5)))
 assert.deepEqual(run(former).circuit.homeRuns,a.circuit.homeRuns)
 const oldInstallation=structuredClone(c);oldInstallation.circuitDesign={...oldInstallation.circuitDesign,installation:{...oldInstallation.circuitDesign.installation,schema:'ias-study-cable-installation/1' as never}}
 assert.throws(()=>run(oldInstallation),/IAS_CABLE_INSTALLATION_INPUT_REQUIRED/)
 const missingFirst=structuredClone(c);delete (missingFirst.circuitDesign.installation as unknown as Record<string,unknown>).firstLighting
 assert.throws(()=>run(missingFirst),/IAS_FIRST_LIGHTING_HAND_INPUT_REQUIRED/)
 const fourth=structuredClone(c);fourth.circuitDesign={...fourth.circuitDesign,spineYMm:2450,spinePitchMm:40}
 const unsupported=run(fourth).circuit.installation
 assert.equal(unsupported.sourceSupported,false,'The Utility north-wall fourth crossing must withhold this three-bore method')
 assert.deepEqual(JSON.parse(JSON.stringify(ins)),ins,'The computed contract must survive the actual CLI JSON boundary')
 const narrow=structuredClone(c);narrow.localHomeRunCandidate={...narrow.localHomeRunCandidate,bayWidthMm:310}
 const rejected=run(narrow)
 assert.equal(rejected.construction.localHomeRunComparison.status,'GEOMETRY_REJECTED')
 assert.equal(rejected.circuit.installation.sourceSupported,false)
})

test('cable path blocks preserve exact pair distances across boundaries and expire on return',async()=>{
 const {segmentDistance}=await import('../../project/had/studies/service-interface-geometry.mjs')
 const a=Array.from({length:98},(_,i)=>[i,0,0])
 const b=Array.from({length:66},(_,i)=>[32,i-32,1])
 const exact=()=>{
  let d=Infinity
  for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++)
   d=Math.min(d,segmentDistance(a[i-1]!,a[i]!,b[j-1]!,b[j]!))
  return d
 }
 for(const z of [1,1+Number.EPSILON,0,4]){
  for(const p of b)p[2]=z
  assert.equal(betweenPaths(a,b),exact())
  assert.equal(betweenPaths(b,a),z)
 }
 assert.equal(betweenPaths([a[0]!],b),Infinity)
 assert.equal(betweenPaths(a,[]),Infinity)
})

test('observable path reads retain per-block order and short-circuit when the first path has no segment',()=>{
 const a=Array.from({length:66},(_,i)=>[i,0,0])
 const reads:string[]=[]
 const b=new Proxy([[0,1,0],[1,1,0]],{get(target,key,receiver){
  if(key==='slice')reads.push(key)
  return Reflect.get(target,key,receiver)
 }})
 assert.equal(betweenPaths([],b),Infinity)
 assert.deepEqual(reads,[])
 assert.equal(betweenPaths(a,b),1)
 assert.deepEqual(reads,['slice','slice','slice'])
 const changing=[[0,1,0],[1,1,0]]
 let visits=0
 Object.defineProperty(changing,0,{get(){if(++visits===2)throw Error('second read');return [0,1,0]}})
 assert.throws(()=>betweenPaths(a,changing),/second read/)
})
