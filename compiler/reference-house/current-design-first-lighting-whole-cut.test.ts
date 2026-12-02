import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {cableStudyPose,type StudyCableInstallationDesign} from './current-design/assemblies/study-cable-installation.js'
import {deriveFirstLightingWholeCut,wholeCutWallSleeveChecks} from './current-design/assemblies/first-lighting-whole-cut.js'
const q=JSON.parse(readFileSync('project/ias/studies/lighting-component-references.json','utf8')).circuitDesign.installation as StudyCableInstallationDesign
// Deliberately bounded fixture: same actual entry/face but no whole-house
// applicability is inferred from these isolated wall checks.
const f={way:'lighting-fixture',verticesMm:[[960,3515,2925],[960,3118.5,2925],[1205,3118.5,2925],[1205,3118.5,250],[1115,3118.5,250]],entryMm:[1115,3118.5,250],wallCrossings:[{wallId:'study-L-north',centreMm:[960,3247.5,2925],coreNormalRangeMm:[3177.5,3317.5],boreDiameterMm:20}],cable:{diameterMm:6.6,kgKm:155},pathMm:[],lengthMm:0,sourceInterfaceMm:[960,3515,2925],chordErrorMm:0}
const wall={id:'study-L-north',a:[500,3247.5],b:[2000,3247.5],t:194} as never
function check(D:number,t=194){const p=cableStudyPose(f,D,50,.1);return wholeCutWallSleeveChecks(p.pathMm,f,[{...wall as object,t} as never],{...q,spatialStepMm:.1},p.errorMm,1)[0]!}
test('raw receiving is straight through the full wall, while final seating loses the actual sleeve mouth',()=>{
 const raw=check(80),seated=check(0),core=check(0,140)
 assert.equal(raw.maximumAxisErrorMm,0)
 assert.ok(raw.reserveMm!>1)
 assert.ok(seated.maximumAxisErrorMm!>5&&seated.reserveMm!<0)
 assert.equal(core.maximumAxisErrorMm,0)
 assert.ok(core.reserveMm!>1,'Core-only clearance cannot establish full-wall sleeve fit')
 // At the physical wall face, the exact R50 quarter-circle already departs
 // from its sleeve axis. This independent value does not use a path sample.
 const exact=50-Math.sqrt(50**2-(3168.5-3150.5)**2)
 assert.ok(exact>3.35&&exact<3.36)
})
test('the wall verdict responds to actual entry geometry and preserves the raw control',()=>{
 const shifted={...f,entryMm:[1115,3078.5,250],verticesMm:f.verticesMm.map((p,i)=>i===0?p:p.map((v,k)=>k===1?v-40:v))}
 const pose=cableStudyPose(shifted,0,50,.1),moved=wholeCutWallSleeveChecks(pose.pathMm,shifted,[wall],{...q,spatialStepMm:.1},pose.errorMm,1)[0]!
 assert.equal(moved.maximumAxisErrorMm,0);assert.ok(moved.reserveMm!>1)
 assert.deepEqual(pose.pathMm[0],cableStudyPose(f,0,50,.1).pathMm[0],'The upstream structural-face join stays fixed')
})
test('missing current walls and nonfinite transfer scalars cannot become an apparent comparison',()=>{
 const actual=JSON.parse(readFileSync('project/ias/studies/working-study-lighting.results.json','utf8')).lighting.circuit.feeders
 const s={bendRadiusMm:50,settingMm:5,clearanceMm:5,tailOrderAllowanceMm:150},b={electrical:{walls:[]}} as never,obstacles=[{id:'fixed',box:[0,0,0,1,1,1]}],crew=[{id:'worker',boxMm:[0,0,0,1,1,1]}]
 assert.throws(()=>deriveFirstLightingWholeCut(b,actual,s,q,obstacles,crew),/CURRENT_SOURCE_REQUIRED/)
 for(const v of [{bendRadiusMm:NaN},{bendRadiusMm:-1},{tailOrderAllowanceMm:Infinity}])assert.throws(()=>deriveFirstLightingWholeCut(b,actual,{...s,...v},q,obstacles,crew),/DOMAIN/)
 for(const v of [{mouthClearMm:NaN},{capOuterMm:-1},{rawPark:{...q.rawPark,slackLoopRadiusMm:NaN}}])assert.throws(()=>deriveFirstLightingWholeCut(b,actual,s,{...q,...v},obstacles,crew),/DOMAIN/)
})
test('independent angle/leg and fine midpoint reconstruction conserves the actual full cut through all phases',()=>{
 const r=JSON.parse(readFileSync('project/ias/studies/first-lighting-whole-cut.results.json','utf8')),fixture=JSON.parse(readFileSync('project/ias/studies/working-study-lighting.results.json','utf8')).lighting.circuit.feeders[1],v=r.prefixVerticesMm as number[][]
 const len=(a:number[],b:number[])=>Math.hypot(...a.map((x,k)=>x-b[k]!))
 let prefix=v.slice(1).reduce((n,p,k)=>n+len(p,v[k]!),0)
 for(let k=1;k<v.length-1;k++){const a=v[k-1]!,p=v[k]!,z=v[k+1]!,u=p.map((x,i)=>(x-a[i]!)/len(p,a)),w=z.map((x,i)=>(x-p[i]!)/len(z,p)),theta=Math.acos(Math.max(-1,Math.min(1,u.reduce((n,x,i)=>n+x*w[i]!,0))));prefix+=q.rawPark.prefixRadiusMm*(theta-2*Math.tan(theta/2))}
 const R=50,x=fixture.verticesMm.at(-2)[0],xin=fixture.verticesMm.at(-4)[0],run=x-fixture.entryMm[0]
 for(const phase of r.phases){let bow=0;const H=phase.bowHeightMm,D=phase.offsetMm,B=phase.entryRadiusMm,n=20000;for(let j=0;j<n;j++){const t=(j+.5)/n;bow+=Math.hypot(H,6*D*t*(1-t))/n}
  const local=r.joinPlaneMm[1]-(fixture.entryMm[1]-D+R)+Math.PI*R+x-xin-2*R+bow+Math.PI*B/2+run-B
  const loop=2*Math.PI*q.rawPark.slackLoopRadiusMm+2*phase.loopDropMm-8*q.rawPark.slackLoopRadiusMm
  assert.ok(Math.abs(prefix+local+150+loop-phase.cutLengthMm)<2e-7)
  assert.ok(Math.abs(phase.polylineCutResidualMm)<.02)
 }
 assert.equal(r.phases.filter((p:{failures:string[]})=>p.failures.length).length,11)
 assert.ok(r.phases.at(-1).wallChecks.find((w:{wallId:string})=>w.wallId==='study-L-north').reserveMm<0)
 assert.deepEqual(r.inletNormalTrial.result.physicalCutLengthsMm,r.physicalCutLengthsMm)
 assert.equal(r.inletNormalTrial.result.rawSiblingDigest,r.rawSiblingDigest)
 assert.equal(r.inletNormalTrial.result.crewDigest,r.crewDigest)
 assert.ok(r.inletNormalTrial.result.phases.every((p:{wallChecks:{wallId:string;reserveMm:number}[]})=>p.wallChecks.find(w=>w.wallId==='study-L-north')!.reserveMm>=0))
 assert.ok(r.inletNormalTrial.result.phases.some((p:{failures:string[]})=>p.failures.some(id=>id.startsWith('retained/'))),'Moving only the inlet does not move the retained box/port assembly')
 assert.equal(r.qualifications.continuousSupportAccepted,false)
 assert.ok(r.finalSleeveFace.nominalTubeToMouthReserveMm>0)
 assert.ok(r.finalSleeveFace.withGuideEccentricityReserveMm<0)
})
