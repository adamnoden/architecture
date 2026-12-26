import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.ts'
import {readAnchorCageSource,replayAnchorCage} from './court-east-anchor-cage.mjs'
import {compileLowerTransitionStudy} from './court-east-lower-grid-transition.mjs'
import {readUpperReverseSource,compileUpperReverse} from './court-east-upper-reverse.mjs'

const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const EPS=1e-7
const near=(a,b)=>Math.abs(a-b)<EPS
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const valid=(x)=>typeof x==='number'&&Number.isFinite(x)
const point=p=>Array.isArray(p)&&p.length===3&&p.every(valid)
const around=(xy,r)=>[xy[0]-r,xy[1]-r,xy[0]+r,xy[1]+r]
const boxGap=(r,a)=>Math.min(a[0]-r[0],a[1]-r[1],r[2]-a[2],r[3]-a[3])
const plan=b=>[b[0],b[1],b[3],b[4]]

function segment(s){
 if(!point(s.a)||!point(s.b)||!(dist(s.a,s.b)>EPS))throw Error('Malformed development segment')
 if(s.kind==='line')return {length:dist(s.a,s.b),at:t=>s.a.map((v,i)=>v+t*(s.b[i]-v))}
 if(s.kind!=='arc'||!point(s.centre)||!point(s.normal)||!valid(s.sweepRad)||!(s.sweepRad>0&&s.sweepRad<=Math.PI/2))throw Error('Malformed development arc')
 const u=sub(s.a,s.centre),R=Math.hypot(...u),n=s.normal.map(v=>v/Math.hypot(...s.normal)),w=cross(n,u)
 if(!(R>EPS)||!near(dot(n,u),0)||!near(dist(s.b,s.centre),R))throw Error('Malformed development arc frame')
 const at=t=>s.centre.map((v,i)=>v+u[i]*Math.cos(t*s.sweepRad)+w[i]*Math.sin(t*s.sweepRad))
 if(dist(at(1),s.b)>EPS)throw Error('Development arc fails endpoint closure')
 return {length:R*s.sweepRad,at}
}
function verticalPath(bar){
 if(!bar.segments?.length)throw Error('Missing starter centreline')
 let prev,total=0
 const ss=bar.segments.map(s=>{
  if(prev&&dist(prev,s.a)>EPS)throw Error('Discontinuous starter '+bar.id)
  prev=s.b
  const p=segment(s)
  if(!(s.b[2]>s.a[2]))throw Error('Nonascending starter '+bar.id)
  // Arc derivative is A cos(t) + B sin(t). Endpoints and all stationary
  // points bound dZ/dtheta exactly on this <= pi/2 authored interval.
  if(s.kind==='arc'){
   const u=sub(s.a,s.centre),n=s.normal.map(v=>v/Math.hypot(...s.normal)),w=cross(n,u)
   const deriv=t=>-u[2]*Math.sin(t)+w[2]*Math.cos(t)
   const q=Math.atan2(-u[2],w[2])
   const ts=[0,s.sweepRad,...Array.from({length:5},(_,i)=>q+(i-2)*Math.PI).filter(t=>t>0&&t<s.sweepRad)]
   if(ts.some(t=>deriv(t)<-EPS))throw Error('Nonmonotone starter arc '+bar.id)
  }
  total+=p.length
  return {...p,s}
 })
 return {start:bar.segments[0].a,end:prev,total,ss,lengthBelow(z){
  let length=0
  for(const p of ss){
   if(z>=p.s.b[2])length+=p.length
   else if(z>p.s.a[2]){
    let a=0,b=1;for(let i=0;i<70;i++){const t=(a+b)/2;if(p.at(t)[2]<z)a=t;else b=t}
    length+=p.length*(a+b)/2
   }
  }
  return length
 }}
}
function requireIds(rows,expected){
 if(new Set(rows.map(r=>r.id)).size!==rows.length||rows.length!==expected.length||!expected.every(id=>rows.some(r=>r.id===id)))throw Error('Missing, duplicate or reclassified P37 development stock')
}
const expected=kind=>Array.from({length:8},(_,i)=>'P37-'+kind+'-'+i)
function receipt(stage,input,result){return {stage,inputDigest:digest(input),resultDigest:digest(result),scope:'geometric-comparison-only'}}
export function readDevelopmentSource(){
 const source=readAnchorCageSource(),mechanical=read('court-east-mechanical-replay.json'),restraint=read('court-east-restraint-replay.json'),grid=read('current-house-grid.json'),layout=read('court-east-anchor-cage-layout.json'),cage=read('court-east-anchor-cage-replay.json'),transition=read('court-east-lower-grid-transition-replay.json')
 if(digest(replayAnchorCage())!==digest(cage)||digest(compileLowerTransitionStudy(grid,restraint,layout))!==digest(transition))throw Error('Stale cage or grid transition evidence')
 const upperInput=read('court-east-upper-reverse-inputs.json'),upperReplay=read('court-east-upper-reverse-replay.json')
 if(digest(compileUpperReverse(readUpperReverseSource(),upperInput))!==digest(upperReplay)||!upperReplay.checks.capture.positiveBothSignsGeometry)throw Error('Stale revised upper capture')
 return {source,mechanical,restraint,grid,layout,cage,transition,upperInput,upperReplay}
}
// Comparison stiffness, not an adopted product, material, safety factor or
// capacity. No lateral restraint is assigned to the removable lining/shaft.
export const trial={schema:'str-court-east-reversible-development/1',bodyDiameterMm:28,lowerReducedLengthMm:130,upperReducedLengthMm:100,illustrativeElasticModulusNmm2:200000,minimumPositiveReserveMm:1}
export function compileDevelopment(d,layout=d.layout,c=trial,previous){
 if(c.schema!==trial.schema||![c.bodyDiameterMm,c.lowerReducedLengthMm,c.upperReducedLengthMm,c.illustrativeElasticModulusNmm2,c.minimumPositiveReserveMm].every(valid)||c.bodyDiameterMm<20||c.illustrativeElasticModulusNmm2<=0||c.minimumPositiveReserveMm<=0)throw Error('Invalid compression comparison')
 const {source,mechanical,restraint,grid,transition,upperReplay}=d
 const head=source.heads.find(x=>x.id==='P37'),gridHead=grid.heads.find(x=>x.id==='P37')
 if(!head||!gridHead||gridHead.siteResistance!==null||head.diameterMm!==gridHead.shaftDiameter||!near(head.capZMm[0],gridHead.capZ[0]))throw Error('Unbound source shaft')
 const starters=layout.bars.filter(b=>b.headId==='P37'&&b.kind==='starter'),links=layout.bars.filter(b=>b.headId==='P37'&&b.kind==='hoop')
 requireIds(starters,expected('H22'));requireIds(links,expected('H8-link'));requireIds(layout.ring.barHeads,expected('H22-head'))
 const group=layout.groups.find(g=>g.id==='P37-cage')
 if(!group||group.settingMeaning!=='total-actual-stock-including-fabrication'||group.settingXYZMm[2]<10||group.withinGroupRelativeXYZMm[2]<1)throw Error('Weakened development setting')
 const independentCutSetting=group.settingXYZMm[2]+10,rel=group.withinGroupRelativeXYZMm[2],cut=head.capZMm[0]
 const linkZ=links.map(b=>{
  const z=b.segments[0]?.a?.[2]
  if(b.diameterMm!==8||!valid(z)||!b.segments.every(s=>near(s.a[2],z)&&near(s.b[2],z)))throw Error('Unbound transverse link')
  return z
 })
 const highestLink=Math.max(...linkZ),lowestLink=Math.min(...linkZ)
 const rows=starters.map(b=>{
  if(b.diameterMm!==22)throw Error('Changed starter diameter requires new selected cage')
  const p=verticalPath(b),hd=layout.ring.barHeads.find(h=>h.barId===b.id)
  if(!hd||dist(hd.xyMm,p.end.slice(0,2))>EPS||!near(hd.zMm[0],p.end[2])||hd.diameterMm!==60||!near(hd.zMm[1]-hd.zMm[0],12))throw Error('Missing positive trial head geometry')
  const shaftLength=p.lengthBelow(cut),capLength=p.total-shaftLength
  const minShaft=p.lengthBelow(cut-independentCutSetting),minCap=p.total-p.lengthBelow(cut+independentCutSetting)
  const bottomLinkBeyondSteelMm=lowestLink-4-p.start[2]-rel
  const topLinkToHeadReserveMm=p.end[2]-(highestLink+4)-rel
  return {id:b.id,headId:hd.id,bottomZ:p.start[2],headUndersideZ:p.end[2],totalCentrelineMm:p.total,shaftBelowCutCentrelineMm:shaftLength,capAboveCutCentrelineMm:capLength,minimumShaftCentrelineAfterSettingMm:minShaft,minimumCapCentrelineAfterSettingMm:minCap,shaftVerticalProjectionAfterSettingMm:cut-independentCutSetting-p.start[2],lowestLinkEndReserveMm:bottomLinkBeyondSteelMm,highestLinkToHeadReserveMm:topLinkToHeadReserveMm,headsNetAnnulusMm2:Math.PI*((hd.diameterMm/2)**2-(b.diameterMm/2)**2),headTopConcreteAfterIndependentSettingMm:head.capZMm[1]-hd.zMm[1]-independentCutSetting,developmentAccepted:false}
 })
 const authoredLayoutChanged=digest(layout)!==digest(d.layout)
 const cage=authoredLayoutChanged?replayAnchorCage({...d.cage.candidate,layout},d.cage.receipts):d.cage
 const localCageRecomputation={revision:cage.revision,geometry:cage.checks.geometry,minimumShaftCoverMm:Math.min(...cage.checks.cover.rows.filter(r=>r.headId==='P37').map(r=>r.shaftCoverAfterFixtureOrSettingMm??Infinity)),previousEvidence:cage.previousEvidence}
 const localDevelopment={cutZ:cut,sourceShaftDiameterMm:head.diameterMm,unboundShaftBaseOrContinuation:true,rows,minimumShaftCentrelineAfterSettingMm:Math.min(...rows.map(r=>r.minimumShaftCentrelineAfterSettingMm)),minimumCapCentrelineAfterSettingMm:Math.min(...rows.map(r=>r.minimumCapCentrelineAfterSettingMm)),lowestLinkEndReserveMm:Math.min(...rows.map(r=>r.lowestLinkEndReserveMm)),nativeLocalCageGeometryComparison:cage.checks.geometry.localGeometryComparison,positiveEndReserve:cage.checks.geometry.localGeometryComparison&&rows.every(r=>r.lowestLinkEndReserveMm>=c.minimumPositiveReserveMm&&r.minimumShaftCentrelineAfterSettingMm>0&&r.minimumCapCentrelineAfterSettingMm>0&&r.highestLinkToHeadReserveMm>=c.minimumPositiveReserveMm&&r.headTopConcreteAfterIndependentSettingMm>=c.minimumPositiveReserveMm),siteResistanceAccepted:false,developmentAccepted:false}
 // 750 is space outside the two cap footprints. It is NOT an available
 // proven development length in the full grid, whose complete steel is unbound.
 // The H20 transition source must be independently recomputed if stock changes.
 const freshTransition=!authoredLayoutChanged?transition:compileLowerTransitionStudy(grid,restraint,layout)
 const proposed=freshTransition.proposedLocalRearForm.comparison
 const gridDevelopment={barId:proposed.candidate.id,westEastStraightBeyondCapsNominalMm:proposed.westAndEastStraightBeyondCapsMm,westEastStraightBeyondCapsAfterAdverse20Mm:proposed.westAndEastStraightBeyondCapsMm.map(v=>v-independentCutSetting),routeStockPass:proposed.authoredTrialStockClear,routeConcretePass:proposed.concreteEnvelopeFits,haunchAdopted:freshTransition.proposedLocalRearForm.adopted,actualGridBarInventoryBound:false,actualDevelopmentAccepted:false}
 const u=mechanical.candidate.upper,n=mechanical.candidate.union,i=mechanical.candidate.installation,ga=mechanical.checks.groundAccess,ac=mechanical.checks.upperCapture
 const t=restraint.candidate.tie.settingEachMm
 const freeStart=ga.sleeveFinalZ[1],freeEnd=ac.mouthZ,L=freeEnd-freeStart
 if(!(L>0&&near(L,mechanical.checks.movement.freeLengthMm)&&near(t,10)&&near(u.rodDiameter,20)&&near(ga.rodZ[0],n.rodBottomZ)))throw Error('Unbound reversible rod geometry')
 const shaft=layout.assembly.removableShaftBoxXYZXYZMm,opening=restraint.candidate.opening.rectXYXYMm,axis=restraint.candidate.tie.axisXYMm
 const keyPlay=upperReplay.checks.capture.shopKeyMaximumPlayEachMm
 if(!(valid(keyPlay)&&keyPlay>=0))throw Error('Unbound key shop play')
 const rad=c.bodyDiameterMm/2,tilt=i.tiltDeg*Math.PI/180,opposing=2*t,move=i.operatingMovementProbeMm
 if(c.lowerReducedLengthMm<n.upperThreadLength||c.upperReducedLengthMm<u.threadEngagement)throw Error('Reduced stem consumes retained threaded engagement')
 const lowerStepZ=ga.rodZ[0]+c.lowerReducedLengthMm,upperStepZ=ga.rodZ[1]-c.upperReducedLengthMm
 const a=lowerStepZ-freeStart,b=upperStepZ-freeStart
 if(!(a>0&&b>a&&b<L))throw Error('Stepped stem consumes actual threaded run-on ends')
 const bodyBox=around(axis,rad),shaftReserve=boxGap(plan(shaft),bodyBox)-opposing-move,openingReserve=boxGap(opening,bodyBox)-opposing-move
 const tiltReserve=boxGap(opening,around(axis,rad/Math.cos(tilt)))-opposing-ga.openingDepthMm*Math.tan(tilt)
 const carriedRad=Math.max(rad,n.jamNutSquare/Math.sqrt(2))+t,carriedSweep=ga.rodLengthMm*Math.sin(tilt)+carriedRad+n.jamNutDepth*Math.sin(tilt)
 const panelToStepReserve=lowerStepZ-n.openPanelZ[1]-t
 const maxBodyDiameterForOuterGaugeMm=2*(Math.min(boxGap(plan(shaft),around(axis,0))-opposing-move,boxGap(opening,around(axis,0))-opposing-move,(boxGap(opening,around(axis,0))-opposing-ga.openingDepthMm*Math.tan(tilt))*Math.cos(tilt))-c.minimumPositiveReserveMm)
 const steppedGeometry={bodyDiameterMm:c.bodyDiameterMm,threadedEndsNominalDiameterMm:u.rodDiameter,authoredReducedEndsMm:[c.lowerReducedLengthMm,c.upperReducedLengthMm],stepZ:[lowerStepZ,upperStepZ],shaftBoxScope:'lower outer removable assembly reservation, NOT a proven empty interior; subtract actual lining/fixings and motion before admission',boundLowerShaftZ:[shaft[2],shaft[5]],unboundUpperBodyLengthMm:Math.max(0,upperStepZ-shaft[5]),unboundCeilingToPlankZ:[shaft[5],restraint.source.floor.plankZMm[0]],fullHeightClearShaftBound:false,maxBodyDiameterForOuterGaugeMm,maxBodyDiameterIncludingAdditionalKeyPlayMm:maxBodyDiameterForOuterGaugeMm-2*keyPlay,additionalShopKeyPlayEachMm:keyPlay,shaftOuterEnvelopeBudgetAfterOpposingAndMovementMm:shaftReserve,shaftOuterEnvelopeBudgetWithAdditionalKeyPlayMm:shaftReserve-keyPlay,openingReserveAfterOpposingAndMovementMm:openingReserve,tiltOpeningAfterOpposingMm:tiltReserve,firstFixEastSweepMm:carriedSweep,firstFixEastReserveMm:i.eastOpenWidth-carriedSweep,lowerToolPanelToStepReserveMm:panelToStepReserve,upperStepBelowMouthMm:freeEnd-upperStepZ,representedEnvelopeBudgetPass:[shaftReserve-keyPlay,openingReserve-keyPlay,tiltReserve-keyPlay,i.eastOpenWidth-carriedSweep-keyPlay,panelToStepReserve,freeEnd-upperStepZ-upperReplay.checks.capture.gapRangeMm[1]].every(x=>x>=c.minimumPositiveReserveMm),wholeStemFitAccepted:false,actualClearShaftGaugeAccepted:false,fabricationThreadRootAndActualRenewalAccepted:false}
 const I=x=>Math.PI*x**4/64,E=c.illustrativeElasticModulusNmm2
 // Rayleigh quotient with sine trial function, exact integral of sin^2
 // for stepped EI, an UPPER bound on ideal pin-ended eigenload.
 const weight=(lo,hi)=>(hi-lo)/2-L/(4*Math.PI)*(Math.sin(2*Math.PI*hi/L)-Math.sin(2*Math.PI*lo/L))
 const gross20I=I(u.rodDiameter),bodyI=I(c.bodyDiameterMm),effective=(gross20I*(weight(0,a)+weight(b,L))+bodyI*weight(a,b))/(L/2)
 const euler=(inertia,K)=>Math.PI**2*E*inertia/(K*L)**2/1000
 const stability={freeZ:[freeStart,freeEnd],freeLengthMm:L,rodGrossSlenderness:L/(u.rodDiameter/4),illustrativeE_Nmm2:E,gross20IdealPinnedCriticalKn:euler(gross20I,1),gross20IdealFixedFixedCriticalKn:euler(gross20I,.5),steppedIdealPinnedRayleighUpperBoundKn:euler(effective,1),steppedGrossIUpperBoundMm4:effective,scope:'ideal straight elastic comparison only; gross Ø20 (not thread root), zero field imperfections/preload, hypothetical end fixity; Rayleigh upper bound is not safe resistance',sourceActualCompressionActionKn:null,lateralGuideAdopted:false,actualBucklingOrEndFixityAccepted:false}
 const receipts=[
  receipt('shaft-head-development',[head,starters,links,layout.ring.barHeads,group,c.minimumPositiveReserveMm],localDevelopment),
  receipt('grid-development',[freshTransition.source,proposed.candidate,independentCutSetting],gridDevelopment),
  receipt('rod-envelope',[u,n,i,shaft,opening,axis,c.bodyDiameterMm,c.lowerReducedLengthMm,c.upperReducedLengthMm,c.minimumPositiveReserveMm,upperReplay.revision],steppedGeometry),
  receipt('rod-stability',[u,n,ga.rodZ,ga.sleeveFinalZ,ac.mouthZ,c.bodyDiameterMm,c.lowerReducedLengthMm,c.upperReducedLengthMm,E],stability),
  receipt('retained-source-gravity',source.unrelatedGravityReceipt,source.unrelatedGravityReceipt)]
 const previousEvidence=(previous?.receipts??[]).map(r=>({stage:r.stage,disposition:receipts.some(x=>x.stage===r.stage&&x.inputDigest===r.inputDigest&&x.resultDigest===r.resultDigest)?'preserved':'withdrawn-stale'}))
 return {schema:'str-court-east-reversible-development-replay/1',source:{cageSource:digest(source),retainedMechanical:digest(mechanical),retainedTransition:digest(transition),upperCapture:digest(upperReplay),authoredLayout:digest(layout)},candidate:c,localDevelopment,localCageRecomputation,gridDevelopment,steppedGeometry,stability,receipts,previousEvidence,holds:['source shaft length, actual starter continuation/cage joint and development, closure, confinement and head connection are unqualified','source lower H20 straight spaces require actual grid reinforcement and qualified bond/development; haunch not adopted','selected upper capture does not qualify compression resistance; no actual end stiffness, thread roots, steel properties, combined signed actions, preload or movement envelope','no ground resistance or construction acceptance'],structuralAdequacyAccepted:false,constructionReadiness:false}
}
// Keep baseline cage exactly intact. Only P37 trial starter run-in is
// extended 10 mm; no historical P30 starter or selected cap is edited.
export function alteredStarterEnds(layout,extraMm){
 if(!valid(extraMm)||Math.abs(extraMm)>40)throw Error('Extension outside local bounded shaft comparison')
 const edited=structuredClone(layout)
 edited.ring.lowerContinuationZ-=extraMm
 for(const b of edited.bars.filter(b=>b.headId==='P37'&&b.kind==='starter')){
  if(!near(b.segments[0].a[2],layout.ring.lowerContinuationZ)||b.segments[0].kind!=='line'||!near(b.segments[0].a[0],b.segments[0].b[0])||!near(b.segments[0].a[1],b.segments[0].b[1]))throw Error('No straight starter run-in available')
  b.segments[0].a[2]-=extraMm
 }
 return edited
}
export function compileDevelopmentStudy(d=readDevelopmentSource()){
 const baseline=compileDevelopment(d),edited=alteredStarterEnds(d.layout,10)
 const extension=compileDevelopment(d,edited,trial,baseline)
 const oversize=compileDevelopment(d,d.layout,{...trial,bodyDiameterMm:36},baseline),smaller=compileDevelopment(d,d.layout,{...trial,bodyDiameterMm:25},baseline)
 return {schema:'str-court-east-reversible-development-study/1',baseline,
  controlledExtension:{extraP37StarterLengthMm:10,authoredLayout:edited,localCageRecomputation:extension.localCageRecomputation,comparison:extension,requiredUnboundShaftContinuation:true,adopted:false},
  smallerStemOuterOnly:{comparison:smaller.steppedGeometry,stability:smaller.stability,previousEvidence:smaller.previousEvidence,adopted:false},
  rejectedOversizeStem:{comparison:oversize.steppedGeometry,stability:oversize.stability,previousEvidence:oversize.previousEvidence},
  acceptedStructuralOrSiteRelease:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const r=compileDevelopmentStudy(),bytes=JSON.stringify(r,null,2)+'\n',out=new URL('court-east-reversible-development-replay.json',import.meta.url)
 if(process.argv.includes('--check')){if(readFileSync(out,'utf8')!==bytes)throw Error('Stale reversible development replay')}
 else if(process.argv.includes('--write'))writeFileSync(out,bytes)
 else process.stdout.write(bytes)
}
