import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.ts'
import {readReentrySources,compileHaunchReentry} from './court-east-haunch-reentry.mjs'
import {readReverseActionsSource,compareReverseActions} from './court-east-reverse-actions.mjs'
import {readCollectorSource,compareCollector} from './court-east-collector.mjs'
import {readRailRenewalSources,compileRailRenewal} from './court-east-rail-renewal.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const must=(v,m)=>{if(!v)throw Error(m)}
const near=(a,b)=>Math.abs(a-b)<1e-7
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],scale=(a,k)=>a.map(v=>v*k)
const yreserve=(a,b)=>Math.max(a[0]-b[1],b[0]-a[1])
const valid=b=>Array.isArray(b)&&b.length===6&&b.every(Number.isFinite)&&[0,1,2].every(i=>b[i+3]>b[i])
const planMargin=(a,b)=>Math.min(b[0]-a[0],b[1]-a[1],a[3]-b[3],a[4]-b[4])
const xyArea=b=>(b[3]-b[0])*(b[4]-b[1])
const yBox=(b)=>[b[1],b[4]]
function ySegment(s){
 // Conservative whole supporting-circle projection is intentional. A nonpositive
 // bound is UNKNOWN/clash requiring detailed replay, never silently ignored.
 if(s.kind==='line')return [Math.min(s.a[1],s.b[1]),Math.max(s.a[1],s.b[1])]
 must(s.kind==='arc'&&s.centre&&s.normal,'Missing actual bar segment')
 const r=Math.hypot(...sub(s.a,s.centre)),n=s.normal.map(v=>v/Math.hypot(...s.normal)),ry=r*Math.sqrt(Math.max(0,1-n[1]**2))
 return [s.centre[1]-ry,s.centre[1]+ry]
}
const barY=(b)=>{const a=b.segments.map(ySegment),r=b.diameterMm/2;return [Math.min(...a.map(v=>v[0]))-r,Math.max(...a.map(v=>v[1]))+r]}
export function readRailHostSource(){
 const source=readReentrySources(),haunch=read('court-east-haunch-reentry-replay.json'),actual=compileHaunchReentry(source)
 must(digest(actual)===digest(haunch),'Stale G120 reentry source')
 const grid=JSON.parse(source.grid.bytes),restraint=JSON.parse(source.restraint.bytes),layout=JSON.parse(source.layout.bytes),transition=JSON.parse(source.transition.bytes),water=JSON.parse(source.water.bytes),roof=read('court-east-roof-normal-actions-replay.json'),reverse=readReverseActionsSource()
 const collector=read('court-east-collector-replay.json')
 must(digest(compareCollector(readCollectorSource(),read('court-east-collector-inputs.json')))===digest(collector),'Stale collector comparison')
 const renewal=read('court-east-rail-renewal-replay.json')
 must(digest(compileRailRenewal(readRailRenewalSources(),read('court-east-rail-renewal-inputs.json')))===digest(renewal),'Stale fitted rail renewal')
 const body={grid,restraint,layout,transition,water,haunch,roof,reverse,collector,renewalHead:renewal.head,renewalHeadTrial:renewal.candidate.head}
 return {...body,identity:digest(body)}
}
export const hostTrial={schema:'str-positive-rail-host-trial/1',id:'north-retained-head',centre:[7950,7450],plateBox:[7905,7410,-642,7995,7490,-630],rodDiameter:16,rodPitchXY:[50,40],headSquare:30,headDepth:10,rodTopZ:-495,rodBottomZ:-642,holeDiameter:18,grooveMouthDiameter:26,grooveDepth:6,continuousShopGroove:true,postSquare:50,postWeldToe:4,continuousPostSeam:true,measuredHoleRodRelativeMm:.5,settingMm:10,relativeHeadSettingMm:1,contactStripInsetY:[32,38],contactStripHalfX:40,trialConcreteCoverMm:40}
export function sameRenewalHead(c,rods,renewalHead,headTrial){
 const eq=(a,b)=>digest(a)===digest(b)
 return eq(c.plateBox,renewalHead.plateBox)&&eq(rods.map(r=>({axis:r.axis,z:[r.rod[2],r.rod[5]],head:r.head,d:c.rodDiameter})),renewalHead.rods.map(r=>({axis:r.axisXYMm,z:r.rodZMm,head:r.positiveHeadBox,d:r.diameterMm})))&&eq(renewalHead.retainedDropPlan,[c.centre[0]-c.postSquare/2,c.centre[1]-c.postSquare/2,c.centre[0]+c.postSquare/2,c.centre[1]+c.postSquare/2])&&c.holeDiameter===headTrial.anchorHoleDiameterMm&&c.grooveMouthDiameter===renewalHead.flushGrooveWeldMouthMm&&c.grooveDepth===renewalHead.flushGrooveWeldDepthMm
}
export function compileRailHost(source,c=hostTrial,previous){
 const {identity,...body}=source;must(identity===digest(body),'Stale rail host source')
 const {grid,restraint,layout,transition,water,haunch,roof,reverse,collector,renewalHead,renewalHeadTrial}=source
 must(c.schema===hostTrial.schema&&valid(c.plateBox)&&c.centre.length===2&&c.centre.every(Number.isFinite)&&Array.isArray(c.rodPitchXY)&&c.rodPitchXY.length===2&&Array.isArray(c.contactStripInsetY)&&c.contactStripInsetY.length===2&&c.contactStripInsetY[1]>c.contactStripInsetY[0]&&Number.isFinite(c.rodBottomZ)&&Number.isFinite(c.rodTopZ)&&[c.rodDiameter,c.headSquare,c.headDepth,c.holeDiameter,c.grooveMouthDiameter,c.grooveDepth,c.postSquare,c.postWeldToe,c.measuredHoleRodRelativeMm,c.settingMm,c.relativeHeadSettingMm,c.trialConcreteCoverMm,...c.rodPitchXY,...c.contactStripInsetY,c.contactStripHalfX].every(v=>Number.isFinite(v)&&v>0)&&c.settingMm>=10&&c.relativeHeadSettingMm>=1,'Malformed/weakened host stock')
 const g=restraint.checks.receiver.shiftedCourtGirder,gr=[g.datum-g.width/2,g.extent[0],g.z[0],g.datum+g.width/2,g.extent[1],g.z[1]],b=c.plateBox,[X,Y]=c.centre
 must(near(X,(b[0]+b[3])/2)&&near(Y,(b[1]+b[4])/2)&&near(b[5],gr[2]),'No face-touch girder seat')
 const rods=[-1,1].flatMap(x=>[-1,1].map(y=>{
  const at=[X+x*c.rodPitchXY[0]/2,Y+y*c.rodPitchXY[1]/2],r=c.rodDiameter/2,h=c.headSquare/2
  return {id:`rod-${x}-${y}`,axis:at,rod:[at[0]-r,at[1]-r,c.rodBottomZ,at[0]+r,at[1]+r,c.rodTopZ],head:[at[0]-h,at[1]-h,c.rodTopZ,at[0]+h,at[1]+h,c.rodTopZ+c.headDepth]}
 }))
 must(rods.every(r=>valid(r.rod)&&valid(r.head)),'No finite embedded head')
 const rodEngagement=b[5]-Math.max(c.rodBottomZ,b[2]),grooveLigament=(c.grooveMouthDiameter-c.holeDiameter)/2-c.relativeHeadSettingMm,grooveEdge=Math.min((b[3]-b[0]-c.rodPitchXY[0])/2,(b[4]-b[1]-c.rodPitchXY[1])/2)-c.grooveMouthDiameter/2-c.relativeHeadSettingMm
 const postWeldReserve=Math.min((b[3]-b[0]-c.postSquare)/2,(b[4]-b[1]-c.postSquare)/2)-c.postWeldToe-c.relativeHeadSettingMm
 const throughPlateAndSeam=near(c.rodBottomZ,b[2])&&rodEngagement>=b[5]-b[2]&&c.grooveDepth<b[5]-b[2]&&c.continuousShopGroove===true&&c.continuousPostSeam===true
 const fabrication={rodEngagementMm:rodEngagement,throughPlateAndSeam,grooveMouthDiameterMm:c.grooveMouthDiameter,grooveDepthMm:c.grooveDepth,grooveLigamentReserveMm:grooveLigament,grooveEdgeReserveMm:grooveEdge,postWeldEdgeReserveMm:postWeldReserve,order:'shop fit integral heads through plate; continuous annular groove weld and inspect flush underside; attach permanent drop with continuous perimeter shop seam; re-inspect interacting heat-affected regions; cast on soffit form before rail installation',actualWeldQualityAndEffectiveThroatAccepted:false,formworkAndErectionAccepted:false}
 const opposed=2*c.settingMm,strip=[...c.contactStripInsetY],holes=rods.map(r=>r.axis),halfY=(b[4]-b[1])/2,halfX=(b[3]-b[0])/2
 const strips=[-1,1].map(s=>{const ys=strip.map(y=>Y+s*y).sort((a,b)=>a-b);return [X-c.contactStripHalfX,ys[0],b[5],X+c.contactStripHalfX,ys[1],b[5]]})
 const stripPlanReserve=Math.min(halfY-strip[1],halfX-c.contactStripHalfX)-c.relativeHeadSettingMm,stripHoleReserve=strip[0]-c.rodPitchXY[1]/2-c.holeDiameter/2-c.relativeHeadSettingMm
 const headSpacing=Math.min(...c.rodPitchXY)-c.headSquare-c.relativeHeadSettingMm
 const embeddedCover=Math.min(...rods.map(r=>Math.min(planMargin(gr,r.head),r.head[2]-gr[2],gr[5]-r.head[5])))-opposed
 const edgeHole=Math.min(halfX-c.rodPitchXY[0]/2,halfY-c.rodPitchXY[1]/2)-c.holeDiameter/2-c.relativeHeadSettingMm
 const headHoleAnnulus=c.headSquare**2-Math.PI*(c.rodDiameter/2)**2
 const stock=[...layout.bars.map(b=>({id:b.id,y:barY(b),role:b.groupId})),...layout.ring.barHeads.map(h=>({id:h.id,y:[h.xyMm[1]-h.diameterMm/2,h.xyMm[1]+h.diameterMm/2],role:'P37-headed-stock'})),{id:transition.selected.candidate.id,y:barY({segments:transition.selected.route.segments,diameterMm:transition.selected.candidate.diameterMm}),role:'continuous local H20'}]
 const envelopeY=[Math.min(...rods.map(r=>r.head[1])),Math.max(...rods.map(r=>r.head[4]))]
 const separations=stock.map(s=>({...s,reserveMm:yreserve(envelopeY,s.y)-opposed}));const minimumKnownStockReserve=Math.min(...separations.map(s=>s.reserveMm))
 const rail=water.renewal.joint.railReference,j=water.renewal.joint,railY=Math.max(...rail.axesY),postY=Math.max(...rail.sidePostY),drop=haunch.reentry.supportReentry.railDropTrial
 const bottom=water.passage.bedEnds[0][1]+(X-water.passage.bedEnds[0][0])*(water.passage.bedEnds[1][1]-water.passage.bedEnds[0][1])/(water.passage.bedEnds[1][0]-water.passage.bedEnds[0][0])+rail.topRelativeBed-rail.sectionVertical
 must(c.postSquare===rail.postSection[0]&&c.postSquare===rail.postSection[1]&&near(Y,postY)&&rail.supportX.includes(X)&&Math.abs(drop.railBottomAtPostMm-bottom)<1e-6,'Changed rail datum')
 const railAt=[X,railY,bottom],movingReserve=b[1]-j.completeCouplingY[1]-opposed-25
 // Contact on the concrete underside is unilateral downward; finite rod heads
 // can geometrically pull upward. Use full signed equilibrium; no friction.
 const contactChecks=[1,-1].map(down=>{
  const F=-down,M=(railY-Y)/1000*F,sgn=Math.sign(down),rowY=-sgn*c.rodPitchXY[1]/2000,patchY=sgn*(strip[0]+strip[1])/2000
  const tension=(-M+patchY*F)/(rowY-patchY),compression=tension+F
  const forceResidual=F+tension-compression,momentResidual=M+rowY*tension-patchY*compression
  must(near(forceResidual,0)&&near(momentResidual,0),'Head equilibrium loss')
  const patch=strips[sgn===1?1:0],area=(patch[3]-patch[0])*(patch[4]-patch[1]);return {railDownKn:down,railForceZKn:F,railMomentXKnm:M,activeRodRowYmm:Y+1000*rowY,activeStripXYZXYZMm:patch,rodRowTensionKn:tension,tensionEachKn:tension/2,stripCompressionKn:compression,nominalStripAreaMm2:area,illustrativeUniformStripPressureMPa:1000*compression/area,forceResidual,momentResidual,positiveMechanism:tension>0&&compression>0,actualPressureLawAndResistanceAccepted:false}
 })
 const p36=grid.heads.find(h=>h.id==='P36'),p37=restraint.candidate.receiver.headCentreXYMm
 must(p36&&p36.siteResistance===null&&grid.heads.find(h=>h.id==='P37').siteResistance===null&&railY>p36.xy[1]&&railY<p37[1],'Changed local girder stations/site hold')
 const B=(railY-p36.xy[1])/(p37[1]-p36.xy[1]),gridStation=reverse.stations['lower-grid']
 const signed=[]
 for(const k of collector.actions.cases){
  const base=k.control
  must(base&&base.sourceIdentity===reverse.sourceIdentity,'Missing same-case G120 control')
  for(const down of [1,-1]){
   const railF=[0,0,-down],p36F=scale(railF,1-B),p37F=scale(railF,B),r36=[...p36.xy,gridStation[2]],r37=[...p37,gridStation[2]],atM=cross(scale(sub(railAt,gridStation),.001),railF),projectedM=add(cross(scale(sub(r36,gridStation),.001),p36F),cross(scale(sub(r37,gridStation),.001),p37F)),residualM=sub(atM,projectedM)
   const control=structuredClone(base);control.id=`${base.id}/rail-${down}`;control.actions=control.actions.map(a=>({...a,caseId:control.id,...(a.id==='lower-grid'?{forceKn:add(a.forceKn,p37F),momentKnm:add(a.momentKnm,residualM)}:{})}))
   const result=compareReverseActions(reverse,control)
   signed.push({caseId:control.id,collectorAddedSteelKn:k.addedSteelKn,exactCollectorControlId:base.id,railDownKn:down,railActionAtXYZMm:railAt,p36DirectProjectionKn:-p36F[2],p37ProjectionKn:-p37F[2],unresolvedLocalGirderMomentKnm:residualM,partitionForceResidualKn:sub(railF,add(p36F,p37F)),partitionMomentResidualKnm:sub(atM,add(projectedM,residualM)),lowerProjection:result.lower.heads,lowerStockContained:result.lowerStockContained,negativeHeadIds:result.lower.negativeHeadIds,p36UpliftUnqualified:down<0,accountingResidual:result.fullWrenchResidual,physicalClosureAccepted:false})
  }
 }
 const geometry={girderBox:gr,plateBox:b,rods,fabrication,contactStrips:strips,plateAreaMm2:xyArea(b),holeRodRadialReserveMm:(c.holeDiameter-c.rodDiameter)/2-c.measuredHoleRodRelativeMm,headSpacingMm:headSpacing,headAnnulusMm2:headHoleAnnulus,headLigamentReserveMm:(c.headSquare-c.rodDiameter)/2-c.relativeHeadSettingMm,platePlanAfterOpposingMm:planMargin(gr,b)-opposed,embeddedHeadCoverAfterOpposingMm:embeddedCover,comparisonCoverReserveMm:embeddedCover-c.trialConcreteCoverMm,edgeHoleReserveMm:edgeHole,stripPlanReserveMm:stripPlanReserve,stripHoleReserveMm:stripHoleReserve,retainedMovingProfileReserveMm:movingReserve,minimumKnownStockReserveMm:minimumKnownStockReserve,knownStockSeparations:separations}
 const renewalHeadMatches=sameRenewalHead(c,rods,renewalHead,renewalHeadTrial)
 const geometricHostComparison=renewalHeadMatches&&Object.entries(geometry).filter(([k])=>k.endsWith('ReserveMm')||k.startsWith('platePlanAfter')||k==='headSpacingMm').every(([,v])=>v>0)&&headHoleAnnulus>0&&throughPlateAndSeam&&grooveLigament>0&&grooveEdge>0&&postWeldReserve>0&&contactChecks.every(x=>x.positiveMechanism)
 const receipts={host:digest([grid,restraint,layout,transition,water,c,geometry,renewalHead,renewalHeadTrial,renewalHeadMatches]),railSigned:digest([collector.actions,roof,reverse.sourceIdentity,c,contactChecks,signed]),unrelatedG120Collar:digest(reverse.upperReplay),unrelatedNativeGravity:digest(reverse.signed.receipts.gravity)}
 return {schema:'str-positive-rail-host/1',scope:'positive finite contact and anchorage geometry comparison, NOT concrete or steel resistance',sourceIdentity:identity,candidate:c,geometry,railAt,renewalHeadMatches,geometricHostComparison,contactChecks,signed,receipts,previousEvidence:previous?Object.entries(previous).map(([stage,receipt])=>({stage,state:receipt===receipts[stage]?'retained':'withdrawn'})):[],actualGirderReinforcementInventoryAvailable:false,actualAnchorDevelopmentAccepted:false,actualCombinedLoadsAccepted:false,foundationResistanceAccepted:false,structuralAdequacyAccepted:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const r=compileRailHost(readRailHostSource()),data=JSON.stringify(r,null,2)+'\n',out=new URL('court-east-positive-rail-host-replay.json',import.meta.url);if(process.argv.includes('--write'))writeFileSync(out,data);else if(process.argv.includes('--check')){if(readFileSync(out,'utf8')!==data)throw Error('Stale rail host replay')}else process.stdout.write(data)}
