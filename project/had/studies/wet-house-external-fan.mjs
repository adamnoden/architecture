// Separate exterior fan task; retain the actual Utility opening and full outside stage.
import assert from 'node:assert/strict'
import {tubeBoxGap} from './wet-terminal-assembly.mjs'
import {bindWetHouseSources} from './wet-house-sources.mjs'
const f=n=>+n.toFixed(6)
export const outerFanSettings={settingEach:10,targetReserve:15,
 actual:{inletAndExhaustAssembly:null,ventilationFlowAndAcoustics:null,fanCaseWeatherAndCondensate:null,independentFoundationAndCapture:null,siteDatumAndApproach:null,stageReauthoringAndFullRemoval:null}}
export function compareWetHouseExternalFan(inputs=bindWetHouseSources(),s=outerFanSettings){
 const {source,bound,prior}=inputs,fan=source.wet.source.retained.fan,geometry=source.wet.source.geometry,stage=geometry.stage,plan=bound.geometry.protectedPlan.utilityStage
 assert.deepEqual(plan,[12250,1200,700,2020]);assert.deepEqual(geometry.stageBox,[12250,1200,0,700,2020,2990])
 assert.deepEqual(fan.path.at(-1),[12000,2100,2500]);assert.deepEqual(fan.ceilingTrapDrainPort.path.at(-1),[12000,2320,2500])
 assert.equal(fan.selectedRoute.maximumCollarOD,247);assert.equal(fan.selectedRoute.maintenance.platform[2],650)
 assert(Object.keys(s.actual).sort().join()===Object.keys(outerFanSettings.actual).sort().join()&&Object.values(s.actual).every(v=>v===null),'No fabricated external facts')
 const wall=geometry.trialWeatherFaceX,stageWest=plan[0],span=stageWest-wall,clearance=s.targetReserve+s.settingEach
 const radius=source.wet.source.retained.paths.find(v=>v.id==='actual-utility-fan-duct-with20mm-supports').radiusWithSupportsMm
 const stageVolume=geometry.stageBox
 const extension=[fan.path.at(-1),[plan[0]+plan[2]+radius+clearance,fan.path.at(-1)[1],fan.path.at(-1)[2]]]
 const direct=f(tubeBoxGap(extension,stageVolume,radius)-s.settingEach)
 const ductWidth=2*(radius+clearance),fanDepth=Math.min(...fan.podPlan.slice(2)),platformWidth=fan.selectedRoute.maintenance.platform[2]
 const rows=[
  {role:'retained duct including supports',sizeMm:2*radius,neededMm:ductWidth,rawSpanMm:span,excessMm:span-ductWidth},
  {role:'rotated source fan pod',sizeMm:fanDepth,neededMm:fanDepth+2*clearance,rawSpanMm:span,excessMm:span-fanDepth-2*clearance},
  {role:'separate maintenance platform footprint',sizeMm:platformWidth,neededMm:platformWidth+2*clearance,rawSpanMm:span,excessMm:span-platformWidth-2*clearance},
  {role:'separate complete source gauge stress (minimum plan direction)',sizeMm:Math.min(...prior.access.gaugeRenewal.sourceGauge.slice(0,2)),neededMm:Math.min(...prior.access.gaugeRenewal.sourceGauge.slice(0,2))+2*s.targetReserve,rawSpanMm:span,excessMm:span-Math.min(...prior.access.gaugeRenewal.sourceGauge.slice(0,2))-2*s.targetReserve}]
 const possibleCentreInterval=[wall+radius+clearance,stageWest-radius-clearance]
 const highAxis=stage.completeTopZ+radius+clearance
 const diagnostics=[]
 if(direct<s.targetReserve)diagnostics.push('east-outlet-extension-in-full-retained-stage')
 if(possibleCentreInterval[0]>possibleCentreInterval[1])diagnostics.push('no-independent-duct-riser-in-wall-to-stage-band')
 if(rows.slice(1).some(v=>v.excessMm<0))diagnostics.push('no-fan-platform-or-handling-territory-in-band')
 return {schema:'had-wet-house-exterior-fan/1',scope:'Necessary comparisons: remote fan east of actual outlet, no new penetration, no structural/fabric or utility-stage change. An external fan distant from that outlet is not ruled out if a new independent route is earned.',settings:s,
  nativeFan:{pod:fan.podPlan,podZ:fan.podZ,duct:fan.path,condensate:fan.ceilingTrapDrainPort.path,platform:fan.selectedRoute.maintenance.platform,oldOutlet:fan.path.at(-1),actualNewAirInlet:null},
  actualStage:stage,stagePlan:plan,stageTaskVolume:stageVolume,wallWeatherFace:wall,spanMm:span,extension,extensionMinimumAfterSettingMm:direct,requiredAxisOverStageMm:highAxis,riseFromActualOutletMm:highAxis-fan.path.at(-1)[2],possibleCentreInterval,minimumStageSeparationIncreaseMm:ductWidth-span,
  reservations:rows,diagnostics,allRepresentedMarginsMeet15:false,actual:s.actual,physicalAcceptance:false,operationalPermission:false}
}
