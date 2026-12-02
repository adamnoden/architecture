import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {cableStudyPose,type StudyCableInstallationDesign} from './current-design/assemblies/study-cable-installation.js'
import {deriveLiningProfile,compareFirstLightingLining,type FirstLightingLiningChoice} from './current-design/assemblies/first-lighting-lining.js'
import {drawFirstLightingLining} from './current-design/assemblies/first-lighting-lining-view.js'
const q=JSON.parse(readFileSync('project/ias/studies/lighting-component-references.json','utf8')).circuitDesign.installation as StudyCableInstallationDesign
const c=JSON.parse(readFileSync('project/ias/studies/first-lighting-lining-inputs.json','utf8')) as FirstLightingLiningChoice
// A declared isolated fixture; whole-house applicability comes from the driver.
const f={way:c.wayId,verticesMm:[[960,3515,2925],[960,3118.5,2925],[1205,3118.5,2925],[1205,3118.5,250],[1115,3118.5,250]],entryMm:[1115,3118.5,250],wallCrossings:[{wallId:c.wallId,centreMm:[960,3247.5,2925],coreNormalRangeMm:[3177.5,3317.5],boreDiameterMm:20}],cable:{diameterMm:6.6,kgKm:155},pathMm:[],lengthMm:0,sourceInterfaceMm:[960,3515,2925],chordErrorMm:0}
const wall={id:c.wallId,a:[500,3247.5],b:[2000,3247.5],t:194,structuralCore:[3177.5,3317.5]} as never
const b={electrical:{walls:[wall]}} as never,s={bendRadiusMm:50,settingMm:5,clearanceMm:5},obstacles=[{id:'remote',box:[10000,10000,0,20,20,20]}],raw={pathMm:[[920,3500,2965],[920,3100,2965]],curveErrorMm:.01},hands={necessaryHandAndArmGeometry:true,hands:[{id:'east-seat-fingers',boxMm:[1202,0,0,23,66,20]},{id:'east-seat-palm',boxMm:[1225,0,0,80,80,80]}]}
const compare=(choice=c,settings=q,fixed=obstacles)=>compareFirstLightingLining(b,f,s,settings,choice,fixed,raw,hands)
test('profile uses the actual full wall and core, with explicit outer body and lining openings',()=>{
 const p=deriveLiningProfile(f,wall,q,c)
 assert.deepEqual(p.fullWallYMm,[3150.5,3344.5]);assert.deepEqual(p.coreYMm,[3177.5,3317.5])
 assert.deepEqual(p.pieces.map(v=>v.toYMm-v.fromYMm),[27,140,27])
 assert.deepEqual(p.liningOpenings[0]!.requiredOpeningDiameterMm,[30,20])
 assert.equal(p.coreBoreDiameterMm,20);assert.equal(p.coreOuterDiameterMm,18);assert.equal(p.coreBodyToBoreReserveMm,0)
 assert.ok(Math.abs(p.shellVolumeMm3-3406*Math.PI)<1e-8)
 assert.ok(Math.abs(p.maximumRadiusSlope-5/27)<1e-12)
 assert.ok(p.conicalInteriorNormalThicknessMm[0]!.thicknessMm<1)
 assert.equal(p.conicalInteriorNormalThicknessMm[1]!.thicknessMm,1)
 const thicker=deriveLiningProfile(f,{...wall as object,t:220}as never,q,c)
 assert.deepEqual(thicker.pieces.map(v=>v.toYMm-v.fromYMm),[40,140,40])
 assert.ok(Math.abs(thicker.maximumRadiusSlope-5/40)<1e-12)
 assert.ok(thicker.shellVolumeMm3>p.shellVolumeMm3)
})
test('Lipschitz profile enclosure clears the tube family and retains the original narrow-mouth rejection',()=>{
 const a=compare(),narrow=compare({...c,roomMouthClearDiameterMm:14})
 assert.equal(a.necessaryGeometry,true);assert.equal(a.phases.length,81)
 assert.ok(a.minimumCableReserveMm>1)
 assert.equal(narrow.necessaryGeometry,false);assert.ok(narrow.minimumCableReserveMm<0)
 assert.equal(a.handProjection.minimumHandXMm,narrow.handProjection.minimumHandXMm,'Changing aperture does not move the current hands')
 assert.equal(a.handProjection.minimumArmXMm,narrow.handProjection.minimumArmXMm,'Changing aperture does not move the current arms')
 assert.deepEqual(a.phases.map(p=>p.offsetMm),narrow.phases.map(p=>p.offsetMm))
 assert.equal(a.qualifications.sealFireAirAcousticAccepted,false)
 assert.equal(a.qualifications.installedAcceptance,false)
 const svg=drawFirstLightingLining(a,f,50,c)
 assert.match(svg,/polyline points="258,120 219,120 /,'The cable extends through the actual far lining, beyond the core north face')
 const smaller=compare({...c,roomMouthClearDiameterMm:24})
 assert.equal(smaller.necessaryGeometry,true)
 assert.equal(smaller.profile.liningOpenings[0]!.requiredOpeningDiameterMm[0],28)
 assert.ok(smaller.profile.shellVolumeMm3<a.profile.shellVolumeMm3)
})
test('independent point/ball samples challenge the profile-gradient and true-tube bound across both lining transitions',()=>{
 const p=deriveLiningProfile(f,wall,q,c),rad=f.cable.diameterMm/2
 let minimumDirect=Infinity
 for(const D of [0,40,80]){const pose=cableStudyPose(f,D,50,.5)
  for(const a of pose.pathMm.filter(v=>v[1]!>=3140&&v[1]!<=3345)){
   const centreGap=p.radiusAt(a[1]!)-Math.hypot(a[0]!-960,a[2]!-2925)
   for(let i=0;i<12;i++)for(let j=0;j<=8;j++){const az=2*Math.PI*i/12,el=Math.PI*j/8,delta=[rad*Math.sin(el)*Math.cos(az),rad*Math.sin(el)*Math.sin(az),rad*Math.cos(el)],v=a.map((x,k)=>x+delta[k]!),gap=p.radiusAt(v[1]!)-Math.hypot(v[0]!-960,v[2]!-2925)
    assert.ok(gap>=centreGap-p.gradientBound*rad-1e-9)
    if(v[1]!>=3150.5&&v[1]!<=3344.5)minimumDirect=Math.min(minimumDirect,gap)
   }
  }
 }
 assert.ok(minimumDirect>3.6)
})
test('a larger core body, new retained obstruction and malformed/missing source cannot inherit a pass',()=>{
 const oversize=compare(c,{...q,sleeveOuterMm:20})
 assert.equal(oversize.profile.coreBodyToBoreReserveMm,-1);assert.equal(oversize.necessaryGeometry,false)
 const blocked=compare(c,q,[...obstacles,{id:'actual-new-body',box:[955,3190,2920,10,10,10]}])
 assert.equal(blocked.necessaryGeometry,false);assert.ok(blocked.hardware.some(h=>h.minimumRetained.id==='actual-new-body'&&h.minimumRetained.reserveMm<0))
 for(const bad of [{...c,roomMouthClearDiameterMm:NaN},{...c,liningRadialShellThicknessMm:2},{...c,unrepresentedCoreBoreMm:24}])assert.throws(()=>deriveLiningProfile(f,wall,q,bad),/PROFILE_DOMAIN/)
 assert.throws(()=>deriveLiningProfile({...f,wallCrossings:[]},wall,q,c),/CURRENT_SOURCE_REQUIRED/)
 assert.throws(()=>deriveLiningProfile(f,{...wall as object,structuralCore:[3177,3317.5]}as never,q,c),/CORE_SOURCE_CONTRADICTION/)
 assert.throws(()=>compare(c,{...q,phaseStepMm:NaN}),/COMPARISON_DOMAIN/)
})
