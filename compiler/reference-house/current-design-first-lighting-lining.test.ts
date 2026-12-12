import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {cableStudyPose,type StudyCableInstallationDesign} from './current-design/assemblies/study-cable-installation.js'
import {deriveLiningProfile,compareFirstLightingLining,type FirstLightingLiningChoice} from './current-design/assemblies/first-lighting-lining.js'
import {drawFirstLightingLining} from './current-design/assemblies/first-lighting-lining-view.js'
const q=JSON.parse(readFileSync('project/ias/studies/lighting-component-references.json','utf8')).circuitDesign.installation as StudyCableInstallationDesign
const c=JSON.parse(readFileSync('project/ias/studies/first-lighting-lining-inputs.json','utf8')) as Exclude<FirstLightingLiningChoice,{schema:'ias-study-lighting-feed/1'}>
const normal=JSON.parse(readFileSync('project/ias/studies/first-lighting-lining-normal-inputs.json','utf8')) as Extract<FirstLightingLiningChoice,{schema:'ias-study-lining-bellmouth/2'}>
// A declared isolated fixture; whole-house applicability comes from the driver.
const f={way:c.wayId,verticesMm:[[960,3515,2925],[960,3118.5,2925],[1205,3118.5,2925],[1205,3118.5,250],[1115,3118.5,250]],entryMm:[1115,3118.5,250],wallCrossings:[{wallId:c.wallId,centreMm:[960,3247.5,2925],coreNormalRangeMm:[3177.5,3317.5],boreDiameterMm:20}],cable:{diameterMm:6.6,kgKm:155},pathMm:[],lengthMm:0,sourceInterfaceMm:[960,3515,2925],chordErrorMm:0}
const wall={id:c.wallId,a:[500,3247.5],b:[2000,3247.5],t:194,structuralCore:[3177.5,3317.5]} as never
const b={electrical:{walls:[wall]}} as never,s={bendRadiusMm:50,settingMm:5,clearanceMm:5},obstacles=[{id:'remote',box:[10000,10000,0,20,20,20]}],raw={pathMm:[[920,3500,2965],[920,3100,2965]],curveErrorMm:.01},hands={necessaryHandAndArmGeometry:true,hands:[{id:'east-seat-fingers',boxMm:[1202,0,0,23,66,20]},{id:'east-seat-palm',boxMm:[1225,0,0,80,80,80]}]}
const compare=(choice:FirstLightingLiningChoice=c,settings=q,fixed=obstacles)=>compareFirstLightingLining(b,f,s,settings,choice,fixed,raw,hands)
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
test('normal offset includes miter junctions and rejects the unchanged bore without inventing supplied tolerances',()=>{
 const a=compare(normal),p=a.profile,budget=p.installationBudget!
 assert.ok(p.conicalInteriorNormalThicknessMm.every(v=>v.thicknessMm===1))
 const radial=Math.hypot(1,5/27)
 assert.ok(Math.abs(p.liningOpenings[0]!.requiredOpeningDiameterMm[0]!-(28+2*radial))<1e-10)
 assert.ok(p.outerPieces![0]!.toYMm>p.coreYMm[0]!)
 assert.ok(Math.abs(budget.maximumBodyDiameterWithinCoreMm-(16+2*radial))<1e-10)
 assert.ok(Math.abs(p.coreBodyToBoreReserveMm-(1-radial))<1e-10)
 assert.ok(Math.abs(budget.requiredCoreBoreDiameterMm-(18+2*radial))<1e-10)
 assert.equal(p.coreBoreDiameterMm,20);assert.equal(a.coreBoreUnchanged,true);assert.equal(a.necessaryGeometry,false)
 assert.equal(budget.suppliedDimensionalTolerances,null)
 const base=compare();assert.deepEqual(a.phases,base.phases,'The clear aperture, cable and all phase allowances are unchanged')
 const reserve=compare({...normal,minimumAdditionalInstallationRadialReserveMm:1})
 assert.ok(Math.abs(reserve.profile.installationBudget!.requiredCoreBoreDiameterMm-budget.requiredCoreBoreDiameterMm-2)<1e-10)
 assert.equal(reserve.necessaryGeometry,false);assert.deepEqual(reserve.phases,a.phases)
 const straight=compare({...normal,roomMouthClearDiameterMm:16})
 assert.ok(Math.abs(straight.profile.coreBodyToBoreReserveMm)<1e-10)
 assert.ok(straight.minimumCableReserveMm<0);assert.equal(straight.necessaryGeometry,false)
 for(const bad of [{...normal,minimumAdditionalInstallationRadialReserveMm:-1},{...normal,minimumAdditionalInstallationRadialReserveMm:NaN},{...normal,liningNormalShellThicknessMm:0},{...normal,suppliedToleranceMm:0},{...normal,liningRadialShellThicknessMm:1}])assert.throws(()=>compare(bad),/PROFILE_DOMAIN/)
})
test('independent segment distances challenge the normal miter shell, including both shifted junctions',()=>{
 const p=deriveLiningProfile(f,wall,q,normal),distance=(v:number[],a:number[],b:number[])=>{const d=b.map((z,k)=>z-a[k]!),t=Math.max(0,Math.min(1,d.reduce((n,z,k)=>n+(v[k]!-a[k]!)*z,0)/d.reduce((n,z)=>n+z*z,0)));return Math.hypot(...v.map((z,k)=>z-a[k]!-t*d[k]!))}
 const inner=p.pieces.map(v=>[[v.fromYMm,v.clearRadiusMm[0]],[v.toYMm,v.clearRadiusMm[1]]])
 for(const face of p.outerPieces!){
  for(let j=0;j<=100;j++){
   const v=[face.fromYMm+(face.toYMm-face.fromYMm)*j/100,face.outerRadiusMm[0]+(face.outerRadiusMm[1]-face.outerRadiusMm[0])*j/100]
   const nearest=Math.min(...inner.map(([a,b])=>distance(v,a!,b!)))
   assert.ok(nearest>=1-1e-9,'The outer boundary may not cut below the declared minimum normal thickness')
  }
 }
 // Independently challenge the whole 1mm neighbourhood, including each exact
 // source vertex. Equal azimuth minimizes dy²+r1²+r2²−2r1r2*cos(delta), so the
 // meridional enclosure also controls the revolved 3D normal tube.
 const outer=(y:number)=>{const z=p.outerPieces!.find(z=>y>=z.fromYMm-1e-9&&y<=z.toYMm+1e-9)!;return z.outerRadiusMm[0]+(z.outerRadiusMm[1]-z.outerRadiusMm[0])*(y-z.fromYMm)/(z.toYMm-z.fromYMm)}
 let minimum=Infinity,count=0
 for(const z of p.pieces)for(let j=0;j<=120;j++){
  const y=z.fromYMm+(z.toYMm-z.fromYMm)*j/120,r=z.clearRadiusMm[0]+(z.clearRadiusMm[1]-z.clearRadiusMm[0])*j/120
  for(let a=0;a<360;a+=3){const yy=y+Math.cos(a*Math.PI/180),rr=r+Math.sin(a*Math.PI/180)
   if(yy<p.fullWallYMm[0]||yy>p.fullWallYMm[1]||rr<p.radiusAt(yy))continue
   minimum=Math.min(minimum,outer(yy)-rr);count++
  }
 }
 assert.ok(count>20000);assert.ok(minimum>=-1e-8)
 const svg=drawFirstLightingLining(compare(normal),f,50,normal)
 assert.match(svg,/30.034 lining opening/);assert.match(svg,/bore budget REJECTED/)
})

test('a straight land keeps the normal miter out of the original bore without weakening cable or installation controls',()=>{
 const choice=JSON.parse(readFileSync('project/ias/studies/first-lighting-lining-land-inputs.json','utf8')) as Extract<FirstLightingLiningChoice,{schema:'ias-study-lining-bellmouth/3'}>
 const a=compare(choice),p=a.profile, budget=p.installationBudget!
 assert.deepEqual(p.pieces.map(v=>v.toYMm-v.fromYMm),[25,2,140,2,25])
 const roomMiter=p.outerPieces![0]!.toYMm
 assert.ok(Math.abs(p.coreYMm[0]!-roomMiter-(2-Math.tan(Math.atan(5/25)/2)))<1e-10)
 assert.ok(p.outerPieces![1]!.fromYMm<p.coreYMm[0]!&&p.outerPieces![1]!.toYMm>p.coreYMm[1]!)
 assert.equal(budget.maximumBodyDiameterWithinCoreMm,18)
 assert.equal(budget.requiredCoreBoreDiameterMm,20)
 assert.equal(budget.reserveAfterRequirementMm,0)
 assert.equal(budget.suppliedDimensionalTolerances,null)
 assert.equal(a.phases.length,81)
 assert.ok(a.minimumCableReserveMm>1.1)
 assert.equal(a.necessaryGeometry,true)
 assert.ok(Object.values(a.qualifications).every(v=>v===false))
 assert.deepEqual(p.liningOpenings.map(v=>[v.fromYMm,v.toYMm]),[[3150.5,roomMiter],[roomMiter,3177.5],[3317.5,p.outerPieces![1]!.toYMm],[p.outerPieces![1]!.toYMm,3344.5]])
 assert.ok(Math.abs(p.liningOpenings[0]!.requiredOpeningDiameterMm[0]!-(28+2*Math.sqrt(1+(.2**2))))<1e-10)
 assert.ok(Math.abs(p.liningOpenings[0]!.requiredOpeningDiameterMm[1]!-20)<1e-10)
 assert.deepEqual(p.liningOpenings[1]!.requiredOpeningDiameterMm,[20,20])
 const short=compare({...choice,straightLiningLandMm:.05}),long=compare({...choice,straightLiningLandMm:25}),reserve=compare({...choice,minimumAdditionalInstallationRadialReserveMm:1})
 assert.equal(short.necessaryGeometry,false);assert.ok(short.minimumCableReserveMm>1&&short.profile.installationBudget!.requiredCoreBoreDiameterMm>20)
 assert.equal(long.necessaryGeometry,false);assert.ok(long.minimumCableReserveMm<0&&long.profile.installationBudget!.requiredCoreBoreDiameterMm===20)
 assert.equal(reserve.necessaryGeometry,false);assert.equal(reserve.profile.installationBudget!.requiredCoreBoreDiameterMm,22)
 assert.deepEqual(reserve.phases,a.phases)
 assert.throws(()=>compare({...choice,straightLiningLandMm:27}),/EXCEEDS_ACTUAL_LINING/)
 assert.throws(()=>compare({...choice,straightLiningLandMm:0}),/PROFILE_DOMAIN/)
 assert.throws(()=>compare({...choice,schema:[choice.schema]} as unknown as FirstLightingLiningChoice),/PROFILE_DOMAIN/)
 assert.match(drawFirstLightingLining(a,f,50,choice),/2 mm land at each core face/)
})

test('a narrower through-core sleeve earns a nominated allowance without a bigger bore or an implied product tolerance',()=>{
 const choice=JSON.parse(readFileSync('project/ias/studies/first-lighting-lining-reserve-inputs.json','utf8')) as Extract<FirstLightingLiningChoice,{schema:'ias-study-lining-bellmouth/4'}>
 const a=compare(choice),p=a.profile,budget=p.installationBudget!,wide=compare({...choice,coreSleeveOuterDiameterMm:18}),narrow=compare({...choice,coreSleeveOuterDiameterMm:13})
 assert.deepEqual(p.pieces.find(v=>v.id==='structural-core')!.clearRadiusMm,[7,7])
 assert.equal(p.coreOuterDiameterMm,16);assert.equal(p.coreBoreDiameterMm,20)
 assert.equal(budget.maximumBodyDiameterWithinCoreMm,16);assert.equal(budget.requiredCoreBoreDiameterMm,20)
 assert.equal(budget.authoredConstructionRadialAllowanceMm,1);assert.equal(budget.minimumAdditionalRadialReserveMm,1)
 assert.equal(budget.reserveAfterConstructionBeforeAdditionalDemandMm,1)
 assert.equal(budget.remainingUnallocatedRadialReserveMm,0);assert.equal(budget.reserveAfterRequirementMm,0);assert.equal(budget.suppliedDimensionalTolerances,null)
 assert.ok(p.conicalInteriorNormalThicknessMm.every(v=>v.thicknessMm===1))
 assert.equal(a.phases.length,81);assert.ok(a.minimumCableReserveMm>1);assert.equal(a.necessaryGeometry,true)
 assert.ok(Object.values(a.qualifications).every(v=>v===false))
 assert.equal(wide.necessaryGeometry,false);assert.equal(wide.profile.installationBudget!.reserveAfterRequirementMm,-1)
 assert.equal(wide.profile.installationBudget!.reserveAfterConstructionBeforeAdditionalDemandMm,0)
 assert.equal(wide.profile.installationBudget!.remainingUnallocatedRadialReserveMm,0)
 const lighterDemand=compare({...choice,minimumAdditionalInstallationRadialReserveMm:.75})
 assert.equal(lighterDemand.profile.installationBudget!.reserveAfterConstructionBeforeAdditionalDemandMm,1)
 assert.equal(lighterDemand.profile.installationBudget!.remainingUnallocatedRadialReserveMm,.25)
 assert.equal(lighterDemand.profile.installationBudget!.reserveAfterRequirementMm,.25)
 assert.deepEqual(lighterDemand.phases,a.phases)
 assert.ok(wide.minimumCableReserveMm>1,'The unchanged 18 mm control fails the bore budget, not the cable')
 assert.equal(narrow.necessaryGeometry,false);assert.ok(narrow.minimumCableReserveMm<0);assert.ok(narrow.profile.installationBudget!.reserveAfterRequirementMm>0)
 const {coreSleeveOuterDiameterMm: _omitted,...incomplete}=choice
 for(const bad of [incomplete,{...choice,coreSleeveOuterDiameterMm:0},{...choice,coreSleeveOuterDiameterMm:2},{...choice,coreSleeveOuterDiameterMm:NaN},{...choice,suppliedToleranceMm:1}]){
  assert.throws(()=>compare(bad as FirstLightingLiningChoice),/PROFILE_DOMAIN/)
 }
 assert.match(drawFirstLightingLining(a,f,50,choice),/1 mm construction \+ 1 mm nominated; 0 mm left/)
})
