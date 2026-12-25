/** G121 isolated pin-first standby-seat comparison; not physical support admission. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {compileRailRenewal,readRailRenewalSources} from './court-east-rail-renewal.mjs'
const here=new URL('.',import.meta.url),read=n=>JSON.parse(readFileSync(new URL(n,here),'utf8'))
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const stored=()=>read('court-east-rail-renewal-replay.json')
const positive=x=>Number.isFinite(x)&&x>0
export function readPinFirstSource(){
 const exact=stored(),fresh=compileRailRenewal(readRailRenewalSources())
 assert.equal(hash(fresh),hash(exact),'Stale frozen renewal replay')
 return {replay:exact,identity:hash(exact)}
}
export const trial={schema:'str-court-east-pin-first-choice/1',reliefDepthMm:3,reliefSouthReserveMm:1,reliefTopology:'rail-strip-only',sleeveGapMm:.375,cheekGapMm:.375,seatRelativeVerticalSettingMm:1,requiresMeasuredSeatRelativeSetting:false}
export const measuredTwo={...trial,reliefDepthMm:2,seatRelativeVerticalSettingMm:.25,requiresMeasuredSeatRelativeSetting:true}
export function comparePinFirst(source,c=trial,previous){
 const r=source.replay
 assert.equal(source.identity,hash(r),'Stale pin-first source identity')
 assert.equal(source.identity,hash(stored()),'Unbound frozen renewal source')
 assert.equal(c.schema,trial.schema,'Wrong pin-first schema')
 assert(['rail-strip-only','full-face'].includes(c.reliefTopology),'Invalid relief topology')
 assert([c.reliefDepthMm,c.reliefSouthReserveMm,c.seatRelativeVerticalSettingMm].every(positive)&&[c.sleeveGapMm,c.cheekGapMm].every(v=>Number.isFinite(v)&&v>=0),'Invalid finite pin-first stock')
 assert(typeof c.requiresMeasuredSeatRelativeSetting==='boolean'&&c.reliefSouthReserveMm>=1,'Weakened relief edge')
 const p=r.pin,k=r.candidate.pin,s=r.seat,j=r.candidate.seat,shop=r.candidate.shopRelativeMm,S=2*r.candidate.settingEachMm
 const q=p.measuredPairSettingMm,bore=(k.sleeveInnerMm-k.diameterMm)/2,cheekClear=(k.slotHeightMm-k.diameterMm)/2
 const sleeveGap=[c.sleeveGapMm-q,c.sleeveGapMm+q],cheekGap=[c.cheekGapMm-q,c.cheekGapMm+q]
 const candidate={...r.candidate,pin:{...k,verticalOffsetMm:bore-c.sleeveGapMm,cheekSlotCentreAbovePinMm:cheekClear-c.cheekGapMm}}
 const updated=compileRailRenewal(readRailRenewalSources(),candidate,r)
 // Actual pin/collar/slot/retainer and fitted tool replay; previous zero-gap
 // screen deliberately fails. New comparator instead accounts for settling.
 const pin={replayed:updated.pin,sleeveDownGapRangeMm:sleeveGap,eachCheekDownGapRangeMm:cheekGap,
  sleeveUpGapRangeMm:sleeveGap.map(v=>2*bore-v).reverse(),eachCheekUpGapRangeMm:cheekGap.map(v=>2*cheekClear-v).reverse(),
  worstTravelToBothCheeksMm:sleeveGap[1]+cheekGap[1],possibleDifferentialCheekGapMm:2*q,
  priorZeroGapCheck:updated.geometryChecks.independentPin,actualEqualCheekContactMeasured:false,actualIndependentSupportVerified:false}
 const [x0,y0,,x1,y1]=s.bodyBox,stripSouth=p.railY[0]-S-c.reliefSouthReserveMm
 const local=c.reliefTopology==='rail-strip-only',cutSouth=local?stripSouth:y0
 const chamberY=[s.pickupXY[1]-j.collarChamberDiameterMm/2-shop,s.pickupXY[1]+j.collarChamberDiameterMm/2+shop]
 const seat={cutPlanMm:[x0,cutSouth,x1,y1],cutTopZByX:s.bearingTopZByX.map(v=>v-c.reliefDepthMm),remainingMinimumShoeThicknessMm:j.minDepthMm-c.reliefDepthMm,
  reliefBeforeAdverseRailSouthMm:p.railY[0]-S-cutSouth,lockChamberYWithShopMm:chamberY,stripToLockChamberMm:cutSouth-chamberY[1],
  topChamberWebAfterShopMm:s.lockGeometry.upperWebMm-(local?0:c.reliefDepthMm),originalLockGeometry:s.lockGeometry,
  neckToJawReserveMm:s.lockGeometry.neckToJawReserveMm+(local?0:c.reliefDepthMm),matchedUndersideResidualMm:updated.fork.matchedUndersideResidualMm,
  removedVolumeMm3:(x1-x0)*(y1-cutSouth)*c.reliefDepthMm,standbyContactAreaAfterSettingMm2:s.bearingOverlapAfterSettingMm2,
  seatRelativeVerticalGapRangeMm:[c.reliefDepthMm-c.seatRelativeVerticalSettingMm,c.reliefDepthMm+c.seatRelativeVerticalSettingMm],
  lowestStandbySeparationAfterPinTravelMm:c.reliefDepthMm-c.seatRelativeVerticalSettingMm-pin.worstTravelToBothCheeksMm,
  retainedBodyBoundingBox:s.bodyBox,retainedFittedTransportZ:updated.transport.fittedTransportZ,
  scope:'Rail-only relief preserves original unmachined latch, lock and matched wedge underside. Standby catch is not credited simultaneously with the pin; actual deflection and impact resistance held.'}
 const fit={pinAssemblyNoInterference:[...sleeveGap,...cheekGap,...pin.sleeveUpGapRangeMm,...pin.eachCheekUpGapRangeMm].every(positive),
  retainedPinStock:[updated.pin.retainerTopToMovingAfter45Mm,updated.pin.cheekLowerLigamentMm,updated.pin.cheekUpperLigamentMm,updated.pin.bottomLigamentMm,updated.pin.topLigamentMm,updated.pin.longitudinalReserveMm,updated.pin.retainerShoulderReserveMm].every(positive),
  originalRouteStillFits:updated.geometryChecks.fork&&updated.geometryChecks.access&&updated.geometryChecks.toolStock&&updated.geometryChecks.head&&updated.geometryChecks.seat&&updated.geometryChecks.preconditions,
  exactHeadRetained:hash(updated.head)===hash(r.head),reliefCoversRail:cutSouth>=y0&&y1>cutSouth&&seat.reliefBeforeAdverseRailSouthMm>=c.reliefSouthReserveMm,
  localLockPreserved:local&&seat.stripToLockChamberMm>0&&seat.topChamberWebAfterShopMm===s.lockGeometry.upperWebMm&&hash(updated.seat.lockGeometry)===hash(s.lockGeometry)&&seat.matchedUndersideResidualMm===0,
  finiteStandbyStock:[seat.remainingMinimumShoeThicknessMm,seat.topChamberWebAfterShopMm,seat.standbyContactAreaAfterSettingMm2].every(positive),
  seatSettingBound:c.seatRelativeVerticalSettingMm>=shop||c.requiresMeasuredSeatRelativeSetting===true&&c.seatRelativeVerticalSettingMm>=q,
  positiveSeparationBeforeUnknownElasticMovement:seat.lowestStandbySeparationAfterPinTravelMm>0}
 const receipts={retainedPin:hash([updated.pin,pin]),standbyRelief:hash([c,seat,fit]),recomputedRoute:hash([updated.pin,updated.fork,updated.transport,updated.toolStock]),retainedToolEnvelope:hash([r.toolStock,seat.retainedFittedTransportZ,seat.retainedBodyBoundingBox]),retainedHead:hash(r.head),unrelatedHaunch:hash(r.receipts.find(x=>x.stage==='unrelated-haunch-source'))}
 return {schema:'str-court-east-pin-first-comparison/1',sourceIdentity:source.identity,candidate:c,pin,seat,fit,geometryComparisonPass:Object.values(fit).every(Boolean),receipts,
  previousEvidence:previous?Object.entries(previous).map(([stage,v])=>({stage,state:receipts[stage]===v?'retained':'withdrawn'})):[],
  sequence:['Fit sleeve and both cheeks with finite noninterference gap; insert positively retained pin before E body assembly.','Install relieved standby seat; prove both cheek contacts, complete independent signed pin/host capacity and measured remaining seat gap under simultaneous actions.','Only after measured independent support, remove E bodies/shields, engage captive pickup, release standby shoe through retained fitted route.','Return seat while pin supports rail; verify measured gap and lock before E reassembly.'],
  holds:['Nominal contact is not measured contact: differential cheek contact, elastic rail/pin/drop/host movement remain unknown.','No original reaction reused as resistance. Actual pin, sleeve, cheek, rail, drop, anchor, girder strengths and service response required before release.','No standby impact or site capacity credit. No worker beneath girder.'],actualMeasuredSettingAccepted:false,actualIndependentSupportVerified:false,physicalRenewalAccepted:false,structuralAdequacyAccepted:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const source=readPinFirstSource(),data=JSON.stringify({independent:comparePinFirst(source),measuredTwo:comparePinFirst(source,measuredTwo),independentTwo:comparePinFirst(source,{...trial,reliefDepthMm:2}),fullFaceTwo:comparePinFirst(source,{...measuredTwo,reliefTopology:'full-face'}),edgeTouchPin:comparePinFirst(source,{...trial,sleeveGapMm:.25,cheekGapMm:.25})},null,2)+'\n',out=new URL('court-east-positive-pin-first-replay.json',here)
 if(process.argv.includes('--write'))writeFileSync(out,data);else if(process.argv.includes('--check'))assert.equal(readFileSync(out,'utf8'),data,'Stale pin-first replay');else process.stdout.write(data)
}
