import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readPositiveInterfaceSource,compilePositiveInterface} from './court-east-positive-interface.mjs'
import {compareCollector} from './court-east-collector.mjs'

// Source-bound stiffness comparison only: no steel grade, weld, column
// fixity, restraint stiffness or actual net simultaneous mast duty assumed.
const here=new URL('.',import.meta.url),E=200000,rho=7850e-9
export function mastChoice(base,variant='strengthening'){
 if(variant==='strengthening')return {...base,mastWidthXMm:44,mastWidthYMm:90,plateOutboardInsetMm:8,courtWestMastInsetMm:36.8,mastInsetMm:50,gardenEastMastInsetMm:55}
 if(variant==='48')return {...base,mastWidthXMm:48,mastWidthYMm:90,plateOutboardInsetMm:6,courtWestMastInsetMm:35.5,mastInsetMm:52,gardenEastMastInsetMm:56}
 if(variant==='near-touch')return {...base,mastWidthXMm:49.7,mastWidthYMm:93.9,plateOutboardInsetMm:5.02,courtWestMastInsetMm:34.94,mastInsetMm:53,gardenEastMastInsetMm:57}
 throw Error('Unrecognized strengthening comparison')
}
export function grossSection(w,h,t,L,demands,solid=false){
 assert([w,h,L].every(x=>Number.isFinite(x)&&x>0),'Invalid mast dimensions')
 assert(solid||Number.isFinite(t)&&t>0&&2*t<Math.min(w,h),'Invalid closed section')
 const iW=solid?0:w-2*t,iH=solid?0:h-2*t
 const area=w*h-iW*iH,Iweak=(h*w**3-iH*iW**3)/12,Istrong=(w*h**3-iW*iH**3)/12,Sweak=Iweak/(w/2),Sstrong=Istrong/(h/2)
 const medianA=solid?null:(w-t)*(h-t),J=solid?Math.max(w,h)*Math.min(w,h)**3*(1/3-.21*Math.min(w,h)/Math.max(w,h)*(1-(Math.min(w,h)/Math.max(w,h))**4/12)):4*medianA**2/(2*((w-t)+(h-t))/t)
 return {shape:solid?'gross solid rectangle':'gross sharp-corner rectangular closed hollow',dimensionsMm:[w,h,solid?null:t],areaMm2:area,IweakMm4:Iweak,IstrongMm4:Istrong,elasticSweakMm3:Sweak,elasticSstrongMm3:Sstrong,idealPinnedEulerKn:Math.PI**2*E*Iweak/L**2/1000,idealPinnedLengthMm:L,assumedE_MPa:E,
  representedMassKg:area*L*rho,illustrativeTorsionConstantMm4:J,torsionMethod:solid?'approximate elastic Saint-Venant rectangle':'closed thin-wall Bredt median-line comparison; not thick-wall product property',
  collectorOnlyDemand:demands,illustrativeStrongAxisStressMPa:demands.MxKnm*1e6/Sstrong,illustrativeThinWallTorsionalShearMPa:solid?null:demands.MzKnm*1e6/(2*medianA*t),actualInteractionOrResistanceAccepted:false}
}
const actionDemand=c=>{
 assert(c.actions.held===false,'Actual inherited unit controls withdrawn')
 const duties=c.actions.cases.flatMap(v=>v.individualHeaderDuties)
 return {MxKnm:Math.max(...duties.map(a=>Math.abs(a.collectorOnlyMxAtMastBaseKnm))),MzKnm:Math.max(...duties.map(a=>Math.abs(a.collectorOnlyMzKnm))),FyKn:Math.max(...duties.map(a=>Math.abs(a.collectorOnlyFyKn))),actualNetMastWrenchAvailable:false}
}
function summarize(c,mat,role){
 const demand=actionDemand(c)
 const w=c.choice.mastWidthXMm,h=c.choice.mastWidthYMm,t=c.choice.mastWallMm,L=c.masts[0].openLengthMm
 const section=grossSection(w,h,t,L,demand)
 assert(c.masts.every(m=>Math.abs(m.idealPinnedGrossEulerKn-section.idealPinnedEulerKn)<1e-7&&Math.abs(m.mastKg-section.representedMassKg)<1e-7),'Changed gross mast section evidence')
 return {role,choice:c.choice,sourceIdentity:c.sourceIdentity,geometry:c.checks,section,masts:c.masts.map(m=>({id:m.id,atXY:m.atXY,base:m.base,mast:m.mast,seatChecks:m.seatChecks,stiffener:m.stiffener,mastKg:m.mastKg,baseKg:m.baseKg})),
  addedStock:c.actions.addedStock,representedSteelMassKg:c.actions.addedStock.reduce((a,b)=>a+b.kg,0),
  signedCases:c.actions.cases.map(v=>({id:v.id,control:v.control,addedSteelKn:v.addedSteelKn,oldC_Knm:v.oldC_Knm,freeRollAtRaisedRailKnm:v.freeRollAtRaisedRailKnm,chords:v.chords,residuals:v.residuals,individualHeaderDuties:v.individualHeaderDuties.map(({comparativeElasticScreen,...duty})=>duty),postAddedWeight:{allFourNativeSeatMargins:v.postAddedWeight.allFourNativeSeatMargins,lowerStockContained:v.postAddedWeight.lowerStockContained,actualUnresolvedWrenchKnKnm:v.postAddedWeight.actualUnresolvedWrenchKnKnm},memberResistanceAccepted:false})),
  material:{profiles:mat.profiles,gaps:mat.gaps,headPockets:mat.headPockets,owner:mat.owner,MATadmitted:false,HADadmitted:false,RWTadmitted:false},collectorReceipts:c.receipts,collectorPreviousEvidence:c.previousEvidence,materialPreviousEvidence:mat.previousEvidence,actualPhysicalAcceptance:false}
}
// Sensitivities retain exact local stock and critical controls but not a duplicate
// of all header/collector comparison arrays; they are reproducible from choice.
function sensitivity(row){
 return {role:row.role,choice:row.choice,sourceIdentity:row.sourceIdentity,section:row.section,
  masts:row.masts.map(({seatChecks,...m})=>({...m,seatChecks:{mastToeToSeatAfterShopMm:seatChecks.mastToeToSeatAfterShopMm,archAfterSeparateMotionMm:seatChecks.archAfterSeparateMotionMm,coreAfterSeparateMotionMm:seatChecks.coreAfterSeparateMotionMm,flangeAndWeldShopMarginMm:seatChecks.flangeAndWeldShopMarginMm,conditionalLocalGeometry:seatChecks.conditionalLocalGeometry}})),
  geometryPassed:row.geometry.geometryPassed,conditionalPositiveSteelGeometry:row.geometry.conditionalPositiveSteelGeometry,
  representedSteelMassKg:row.representedSteelMassKg,addedSteelKn:row.signedCases.map(x=>x.addedSteelKn),
  materialReservationsXZ:row.material.profiles.map(x=>x.comparisonReservationXZ),collectorReceipts:row.collectorReceipts,actualPhysicalAcceptance:false}
}
export function compileMastStrengthening(source=readPositiveInterfaceSource()){
 // Baseline is authenticated by exact collector source + independently
 // regenerated stored collector and ordinary-eave MAT facts.
 const old=compilePositiveInterface(source),baseline=source.collectorReplay,b=source.baselineChoice,s=source.collectorSource
 const CW=baseline.masts.find(m=>m.id==='portal-court/west'),native=s.native.geometry.seats.find(m=>m.id==='portal-court/west'),d=b.settingMm+b.movementScreenMm,shopToe=b.shopRelativeMm+b.weldToeMm
 const left=CW.base[0]+shopToe,right=CW.mast[3]+CW.seatChecks.archAfterSeparateMotionMm
 const depth=s.wallCoreFaces.court[1]-s.wallCoreFaces.court[0]-2*d
 const maximumOutboardLeft=native.steelContact[0]+2*shopToe
 const bounds={CWCurrentPlateStrictMastX:[left,right],currentPlateWidthUpperTouchMm:right-left,CWCurrent32CentreStrictX:[left+b.mastWidthXMm/2,right-b.mastWidthXMm/2],CWCurrent32CentreShiftOpenMm:[left+b.mastWidthXMm/2-CW.atXY[0],right-b.mastWidthXMm/2-CW.atXY[0]],CWCoreDepthUpperTouchMm:depth,
  alternatePlateMastLeftLowerTouchMm:maximumOutboardLeft,alternatePlateWidthUpperTouchMm:right-maximumOutboardLeft,
  scope:'Open intervals: positive margins mandatory. Current plate toe, actual arch extreme, wall core, seat flange and stiffener all bound; not product sizes or approved margins.'}
 const B=summarize(baseline,old,'inherited 32 comparison'),rows=[]
 for(const v of ['strengthening','48','near-touch']){
  const candidate=mastChoice(b,v),c=compareCollector(s,candidate,baseline.receipts),mat=compilePositiveInterface(source,candidate,old)
  const row=summarize(c,mat,v==='strengthening'?'preferred comparative next stiffness trial':v==='48'?'more intrusive/smaller reserve sensitivity; not selected':'near-touch sensitivity rejected as practical design allowance')
  assert(c.checks.conditionalPositiveSteelGeometry&&c.checks.motionClear,'Candidate lost represented geometry')
  rows.push(row)
 }
 const preferred=rows[0],solid=grossSection(b.mastWidthXMm,b.mastWidthYMm,null,CW.openLengthMm,actionDemand(baseline),true)
 solid.addedFourMastWeightKn=(solid.representedMassKg-CW.mastKg)*4*9.81/1000
 solid.sameCaseReanalysisAccepted=false
 return {schema:'str-court-east-positive-mast-strengthening/1',source:{collectorIdentity:baseline.sourceIdentity,collectorReceipts:baseline.receipts,MATBlob:old.sources.matBlob},bounds,baseline:B,preferred,nextIntrusive:sensitivity(rows[1]),nearTouch:sensitivity(rows[2]),sameEnvelopeSolid:solid,
  verdict:'Widened 44×90×6 with finite plate/axis changes is first next strengthening comparison; unchanged 32 remains exact baseline. 48 and near-touch not selected; no manufactured stock/gate transition. Midpoint lateral restraint would idealize Euler ×4 but genuine independent lateral stiffness/support to native frame absent; no masonry tension credited.',
  actualNetMastActionAvailable:false,actualSteelGradeAvailable:false,structuralAdequacyAccepted:false,constructionReadiness:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const b=JSON.stringify(compileMastStrengthening(),null,2)+'\n',out=new URL('court-east-positive-mast-strengthening-replay.json',here)
 if(process.argv.includes('--write'))writeFileSync(out,b)
 else if(process.argv.includes('--check'))assert.equal(readFileSync(out,'utf8'),b,'Stale mast strengthening replay')
 else process.stdout.write(b)
}
