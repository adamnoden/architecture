import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.js'
import {roofRingFaces,type RingRoofSource} from '../../../compiler/reference-house/georgian/roof-surfaces.js'
import {readNorthLoggiaSource} from './north-loggia-seat-closure.js'
import type {NorthLoggiaSource} from '../../../compiler/reference-house/structural-north-loggia-seat.js'

type V=[number,number,number]
type Port='portal-court'|'portal-garden'|'lower-grid'
type PortalId=Exclude<Port,'lower-grid'>
type Action={id:Port,caseId:string,atXYZMm:V,forceKn:V,momentKnm:V}
type Control={id:string,kind:'correlated-interface-control',sourceIdentity:string,gf:number,qf:number,tieKn:number,tieMomentKnm:[number,number],actions:Action[],motion:{offsetXYMm:[number,number],rotationRad:[number,number],bodyRiseMm:number}}
type ReverseSource={sourceIdentity:string,stations:Record<Port,V>,axes:[number,number],signed:{receipts:{gravity:string,unrelated:unknown}}}
type ReverseResult={id:string,fullWrenchResidual:number[],fullWrenchResidualIsAccountingOnly:boolean,internalPairResidual:number[],
 beforeUnqualifiedPlaceholders:{incomingWrenchKnKnm:number[],projectedNormalAllocationWrenchKnKnm:number[],actualUnresolvedWrenchKnKnm:number[],placeholderAccountingResidual:number[],allPhysicalExitsOrReactionsQualified:boolean},lowerStockContained:boolean,portal:{id:string,seats:{id:string,downKn:number,atXYMm:[number,number]}[],finiteCourtEastContact:null|{nonnegativeFiniteWitness:boolean},negativeSeatIds:string[],wrenchResidual:number[],unresolvedWrenchBeforePlaceholderKnKnm:number[],compressionOnlySeatProjection:boolean}[],lower:{heads:{id:string,downKn:number}[],negativeHeadIds:string[],wrenchResidual:number[],unresolvedWrenchBeforePlaceholderKnKnm:number[]},normalContactComparison:{normalContactGeometryPossible:boolean},actualCombinedDemandAccepted:false,fullSignedStructuralPathAccepted:false}
const reverseApi=createRequire(import.meta.url)('./court-east-reverse-actions.mjs') as {
 readReverseActionsSource:()=>ReverseSource,
 compareReverseActions:(source:ReverseSource,c:Control)=>ReverseResult,
 rectangularContact:(rect:readonly number[],normalKn:number,xy:readonly number[])=>{nonnegativeFiniteWitness:boolean,reason?:string}
}
const read=<T>(n:string):T=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8')) as T
const must=(v:unknown,msg:string)=>{if(!v)throw new Error(msg)}
const near=(a:number,b:number)=>Math.abs(a-b)<1e-7
const v=(a:readonly number[]):V=>{must(a.length===3&&a.every(Number.isFinite),'Expected finite XYZ vector');return [a[0],a[1],a[2]]}
const add=(a:V,b:V):V=>v(a.map((n,i)=>n+b[i]))
const sub=(a:V,b:V):V=>v(a.map((n,i)=>n-b[i]))
const scale=(a:V,k:number):V=>v(a.map(n=>n*k))
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=(a:V)=>Math.hypot(...a)
const dot=(a:V,b:V)=>a.reduce((s,n,i)=>s+n*b[i],0)
const eq=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((n,i)=>near(n,b[i]))
const vecZero=():V=>[0,0,0]
const balance=(a:readonly number[],b:readonly number[],why:string)=>{must(eq(a,b),why);return a.map((n,i)=>n-b[i])}
type RoofSource={schema:'str-court-east-roof-normal-source/1',basis:unknown,roof:RingRoofSource,portalSpanXMm:[number,number],portalStations:Record<PortalId,V>,portalGeometry:readonly Pick<NorthLoggiaSource['portals'][number],'id'|'wallId'|'wallFacesYMm'|'ends'>[]}
type RoofInput={schema:'str-court-east-roof-normal-inputs/1',roofSourceIdentity:string,reverseSourceIdentity:string,clipXMm:[number,number],pressureMagnitudeKnM2:number,controls:[string,string],scope:string}
const sourceFile='court-east-roof-normal-actions-source.json',inputFile='court-east-roof-normal-actions-inputs.json',replayFile='court-east-roof-normal-actions-replay.json'
/** Calls the current /10 native geometry path exactly once; NEVER evaluates
 * raised-seat choice or resurrects the old raised C reaction schedule. */
export function readLiveRoofNormalSource(reverse=reverseApi.readReverseActionsSource()):RoofSource{
 const {basis,source}=readNorthLoggiaSource()
 const n=read<{source:unknown}>('steel-precast-upper-envelope-core.json')
 must(digest(basis)===digest(n.source),'Native /10 roof geometry case does not match signed gravity')
 const portalStations={} as Record<PortalId,V>
 for(const p of source.portals){
  must(eq(p.ends.map(e=>e.reactionXYMm[0]),reverse.axes),'Actual portal span changed')
  const station=reverse.stations[p.id]
  must(near(p.seatYMm,station[1])&&near(source.steelTopZMm,station[2]),'Transfer station no longer binds current datum')
  portalStations[p.id]=station
 }
 must(Object.keys(portalStations).length===2,'Missing paired north portal')
 return {schema:'str-court-east-roof-normal-source/1',basis,roof:source.roof,portalSpanXMm:reverse.axes,portalStations,
  portalGeometry:source.portals.map(p=>({id:p.id,wallId:p.wallId,wallFacesYMm:p.wallFacesYMm,ends:p.ends}))}
}
function checkRoofSource(source:RoofSource,reverse:ReverseSource){
 must(source.schema==='str-court-east-roof-normal-source/1'&&digest(source.basis)===digest(read<{source:unknown}>('steel-precast-upper-envelope-core.json').source),'Stale native roof basis')
 must(eq(source.portalSpanXMm,reverse.axes)&&(['portal-court','portal-garden'] as const).every(id=>eq(source.portalStations[id],reverse.stations[id])),'Stale local portal stations')
 must(source.portalGeometry.length===2&&source.portalGeometry.every(p=>p.ends.length===2&&p.ends.every((e,i)=>near(e.reactionXYMm[0],source.portalSpanXMm[i])&&near(e.reactionXYMm[1],source.portalStations[p.id][1])&&e.steelContactXYXYMm.length===4&&e.steelContactXYXYMm.every(Number.isFinite))),'Stale finite portal seat geometry')
}
/** Clip convex canonical planar surface against a vertical X plane; preserve
 * interpolated Y and Z (not a plan area approximation). */
function clip(poly:V[],x:number,keepAbove:boolean):V[]{
 const inside=(p:V)=>keepAbove?p[0]>=x:p[0]<=x
 const out:V[]=[]
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],sa=inside(a),sb=inside(b)
  if(sa)out.push(a)
  if(sa!==sb){const t=(x-a[0])/(b[0]-a[0]);out.push([x,a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])])}
 }
 return out.filter((p,i)=>!eq(p,out[(i+out.length-1)%out.length]))
}
export function roofNormalField(roof:RingRoofSource,faceId:'roof-outer-2-0'|'roof-inner-2-0',clipXMm:[number,number],pressureKnM2:number,station:V){
 must(clipXMm.every(Number.isFinite)&&clipXMm[0]<clipXMm[1]&&Number.isFinite(pressureKnM2),'Invalid field clip/pressure')
 const face=roofRingFaces(roof).find(f=>f.id===faceId)
 if(!face)throw Error('Canonical north top roof face missing')
 const poly=face.vertices.map(p=>v([p.x,p.y,p.z])),clipped=clip(clip(poly,clipXMm[0],true),clipXMm[1],false)
 must(clipped.length>=3,'No finite clipped roof face')
 let area=0,areaVec=vecZero(),first=vecZero()
 const facets:{areaM2:number,centroidXYZMm:V,areaVectorM2:V}[]=[]
 for(let i=1;i<clipped.length-1;i++){
  const [a,b,c]=[clipped[0],clipped[i],clipped[i+1]],av=scale(cross(sub(b,a),sub(c,a)),.5/1e6),A=norm(av),cent=scale(add(add(a,b),c),1/3)
  area+=A;areaVec=add(areaVec,av);first=add(first,scale(cent,A))
  if(A>0)facets.push({areaM2:A,centroidXYZMm:cent,areaVectorM2:av})
 }
 must(area>0&&areaVec[2]>0&&near(norm(areaVec),area),'Canonical face not coherent planar upward field')
 const centroid=scale(first,1/area),normal=scale(areaVec,1/area),F=scale(areaVec,-pressureKnM2)
 const M=cross(scale(sub(centroid,station),1/1000),F)
 // Cross-check triangulated field forces and moments DIRECTLY at station.
 const fromFacets=facets.reduce((w,t)=>{const f=scale(t.areaVectorM2,-pressureKnM2),m=cross(scale(sub(t.centroidXYZMm,station),1/1000),f);return {F:add(w.F,f),M:add(w.M,m)}},{F:vecZero(),M:vecZero()})
 const residual=balance([...F,...M],[...fromFacets.F,...fromFacets.M],'Triangle integration lost wrench')
 const zmin=Math.min(...clipped.map(p=>p[2])),zmax=Math.max(...clipped.map(p=>p[2]))
 const yspan=Math.max(...clipped.map(p=>p[1]))-Math.min(...clipped.map(p=>p[1]))
 return {faceId,clipXMm,pressureKnM2,verticesXYZMm:clipped,areaM2:area,areaVectorM2:areaVec,normalOutward:normal,planAreaM2:areaVec[2],centroidXYZMm:centroid,slopeRiseMm:zmax-zmin,depthYMm:yspan,
  transferredAtXYZMm:station,forceKn:F,momentKnm:M,wrenchIntegrationResidual:residual,normalResultantAligned:near(Math.abs(dot(F,normal)),norm(F)),actualHeelDistributionAccepted:false}
}
function finiteNativeSeats(source:RoofSource,integrated:ReverseResult){
  // The roof lane now owns actual native geometry for ALL four seat faces,
  // unlike the preceding comparison whose non-court-east ports were sign-only.
 return integrated.portal.map(p=>{
   const geom=source.portalGeometry.find(g=>g.id===p.id)
   if(!geom)throw Error('Missing finite native seat faces')
   const contacts=p.seats.map((r,i)=>({id:r.id,atXYMm:r.atXYMm,forceKn:r.downKn,contactRectXYXYMm:geom.ends[i].steelContactXYXYMm,
    contact:reverseApi.rectangularContact(geom.ends[i].steelContactXYXYMm,r.downKn,r.atXYMm)}))
   const F=contacts.reduce((n,r)=>n+r.forceKn,0),Y=source.portalStations[geom.id][1]
   const demandedFirstY=contacts.reduce((n,r)=>n+r.forceKn*(r.atXYMm[1]-Y)/1000,0)
   // Static bound for ALL possible nonnegative normal pressure distributions
   // on both fixed finite faces given these same projected seat forces.
   const compressionOnly=contacts.every(r=>r.forceKn>=0),min=compressionOnly?contacts.reduce((n,r)=>n+r.forceKn*(r.contactRectXYXYMm[1]-Y)/1000,0):null,
     max=compressionOnly?contacts.reduce((n,r)=>n+r.forceKn*(r.contactRectXYXYMm[3]-Y)/1000,0):null
   const deficit=min===null||max===null?null:Math.max(0,min-demandedFirstY,demandedFirstY-max)
   return {portalId:p.id,normalResultantKn:F,contacts,demandedFirstYAboutStationKnm:demandedFirstY,
    possibleNormalFirstYBoundsKnm:[min,max],minimumMissingTransverseMomentKnm:deficit,
    bothFiniteWitnesses:contacts.every(r=>r.contact.nonnegativeFiniteWitness),actualTransverseRestraintAccepted:false}
  })
}
type Interval=[number,number]
function overlap(intervals:Interval[]):Interval|null{
 const lo=Math.max(...intervals.map(r=>r[0])),hi=Math.min(...intervals.map(r=>r[1]))
 return lo<=hi?[lo,hi]:null
}
const closestToZero=([a,b]:Interval)=>a<=0&&b>=0?0:a>0?a:b
/** Required external roll transfer hypothesis: add +C free Mx court and -C
 * garden. Algebraic pair self-balanced; actual path/compatibility absent. */
function pairedRollTransfer(source:RoofSource,reverse:ReverseSource,control:Control,original:ReturnType<typeof finiteNativeSeats>){
 const portalIntervals=original.map(p=>{
  const [min,max]=p.possibleNormalFirstYBoundsKnm,D=p.demandedFirstYAboutStationKnm,F=p.normalResultantKn
  const k=p.portalId==='portal-court'?1:-1
  if(min===null||max===null||F<=0)return {portalId:p.portalId,aggregateNecessaryInterval:null,commonShiftInterval:null}
  // With +C at court, demanded first Y becomes D-C; garden D+C.
  const agg:Interval=k===1?[D-max,D-min]:[min-D,max-D]
  // Same prior projection's common shift y' = y - k*1000*C/F.
  // Endpoints are limiting centroids, not finite pressure.
  const seats=p.contacts.map(r=>{
   const y=r.atXYMm[1],a=(y-r.contactRectXYXYMm[3])*F/1000*k,b=(y-r.contactRectXYXYMm[1])*F/1000*k
   return [Math.min(a,b),Math.max(a,b)] as Interval
  })
  return {portalId:p.portalId,aggregateNecessaryInterval:agg,commonShiftInterval:overlap(seats)}
 })
 const intersect=(k:'aggregateNecessaryInterval'|'commonShiftInterval')=>portalIntervals.every(p=>p[k]!==null)?overlap(portalIntervals.map(p=>p[k]!)):null
 const aggregateOverlap=intersect('aggregateNecessaryInterval'),allocationOverlap=intersect('commonShiftInterval')
 const trial=(role:string,C:number)=>{
  const id=control.id+'-'+role,actions:Action[]=control.actions.map(a=>{
   const k=a.id==='portal-court'?1:a.id==='portal-garden'?-1:0
   return {...a,caseId:id,momentKnm:add(a.momentKnm,[k*C,0,0])}
  })
  const delta=actions.reduce((w,a,i)=>{
   const before=control.actions[i],dF=sub(a.forceKn,before.forceKn)
   must(eq(a.atXYZMm,before.atXYZMm),'Roll trial moves action station')
   return {force:add(w.force,dF),moment:add(w.moment,add(sub(a.momentKnm,before.momentKnm),cross(scale(a.atXYZMm,1/1000),dF)))}
  },{force:vecZero(),moment:vecZero()})
  const transferPairResidual=balance([...delta.force,...delta.moment],[0,0,0,0,0,0],'Transferred couple pair not self-balanced')
  const integrated=reverseApi.compareReverseActions(reverse,{...control,id,actions}),finite=finiteNativeSeats(source,integrated)
  return {role,transferredRollCoupleKnm:C,transferPairResidual,control:{...control,id,actions},
   finiteNativeSeats:finite,allFourFiniteGeometry:finite.every(p=>p.bothFiniteWitnesses),
   lowerProjection:integrated.lower,lowerStockContained:integrated.lowerStockContained,
   unqualifiedLocalPortalWrenches:integrated.portal.map(p=>({id:p.id,unresolved:p.unresolvedWrenchBeforePlaceholderKnKnm})),
   beforeUnqualifiedPlaceholders:integrated.beforeUnqualifiedPlaceholders,accountingResidual:integrated.fullWrenchResidual,
   actualTransferCouplePathAccepted:false,physicalClosureAccepted:false}
 }
 const trials=[]
 if(aggregateOverlap)trials.push(trial('aggregate-closest-boundary',closestToZero(aggregateOverlap)))
 if(allocationOverlap)trials.push(trial('common-shift-closest-boundary',closestToZero(allocationOverlap)))
 if(allocationOverlap&&allocationOverlap[1]>allocationOverlap[0])trials.push(trial('strict-interior',(allocationOverlap[0]+allocationOverlap[1])/2))
 return {signConvention:'+C free Mx court, -C garden; independently imposed self-balanced pair, not actual roof response',
  portalIntervals,aggregateOverlap,allocationOverlap,endpointPressureHeld:true,trials,realTransferCouplePathAccepted:false,structuralAcceptance:false}
}
export function compileRoofNormalActions(source:RoofSource,input:RoofInput,reverse=reverseApi.readReverseActionsSource()){
 checkRoofSource(source,reverse)
 must(input.schema==='str-court-east-roof-normal-inputs/1'&&input.roofSourceIdentity===digest(source)&&input.reverseSourceIdentity===reverse.sourceIdentity,'Stale roof/action identity')
 must(input.clipXMm[0]>=source.portalSpanXMm[0]&&input.clipXMm[1]<=source.portalSpanXMm[1]&&input.clipXMm[0]<input.clipXMm[1]&&near(input.pressureMagnitudeKnM2,1),'Expected explicit clipped span, signed unit pressure')
 const previous=read<{cases:Control[]}>('court-east-reverse-actions-inputs.json')
 const comparison=[1,-1].map((sign,i)=>{
  const pressure=sign*input.pressureMagnitudeKnM2,base=previous.cases.find(c=>c.id===input.controls[i])
  if(!base||base.sourceIdentity!==reverse.sourceIdentity||base.tieKn!==sign)throw Error('Missing exact correlated grid/tie signed control')
  const id=sign===1?'unit-normal-pressure':'unit-normal-suction'
  const court=roofNormalField(source.roof,'roof-inner-2-0',input.clipXMm,pressure,source.portalStations['portal-court'])
  const garden=roofNormalField(source.roof,'roof-outer-2-0',input.clipXMm,pressure,source.portalStations['portal-garden'])
  // Explicit falsifiable route: each whole clipped field's exact wrench enters
  // ONE portal. Neither real heel sharing nor edge restraint inferred.
  const actions:Action[]=[{id:'portal-court',caseId:id,atXYZMm:court.transferredAtXYZMm,forceKn:court.forceKn,momentKnm:court.momentKnm},
   {id:'portal-garden',caseId:id,atXYZMm:garden.transferredAtXYZMm,forceKn:garden.forceKn,momentKnm:garden.momentKnm},
   ...base.actions.filter(a=>a.id==='lower-grid').map(a=>({...a,caseId:id}))]
  const integrated=reverseApi.compareReverseActions(reverse,{...base,id,actions})
  const allFourNativeSeatContacts=finiteNativeSeats(source,integrated)
  const rollTransfer=pairedRollTransfer(source,reverse,{...base,id,actions},allFourNativeSeatContacts)
  return {id,pressure,assignmentHypothesis:'all clipped inner north field to court portal and all clipped outer north field to garden portal; no actual heel split',fields:[court,garden],integrated,allFourNativeSeatContacts,rollTransfer,
   controlBasis:base.id,independentControlBasis:'selected grid vector, T sign/magnitude and connector couple are independent chosen controls, never induced from roof pressure',actualPressureCoefficientAndHeelDemandAvailable:false}
 })
 for(const [a,b] of comparison[0].fields.map((a,i)=>[a,comparison[1].fields[i]])){
  balance(a.forceKn,scale(b.forceKn,-1),'Pressure signs are not exact opposites')
  balance(a.momentKnm,scale(b.momentKnm,-1),'Pressure moments are not exact opposites')
 }
 return {schema:'str-court-east-roof-normal-actions/1',sourceIdentity:digest(source),candidateIdentity:digest(input),comparisons:comparison,
  receipts:{roofDependent:digest({source,input,comparison}),nativeGravity:reverse.signed.receipts.gravity,unrelated:reverse.signed.receipts.unrelated},
  holds:['real roof pressure field/coefficients and load combinations absent','actual roof-to-heel/portal distribution and restraint, movement and compatible action unresolved','other unclipped fields and whole-house responses not represented','no tensile pad, rod compression, foundation or material capacity credit'],
  completeSignedPathAccepted:false,actualRoofActionsAvailable:false,constructionReadiness:false}
}
export function defaultRoofNormalInput(source:RoofSource,reverse=reverseApi.readReverseActionsSource()):RoofInput{return {
 schema:'str-court-east-roof-normal-inputs/1',roofSourceIdentity:digest(source),reverseSourceIdentity:reverse.sourceIdentity,clipXMm:source.portalSpanXMm,
 pressureMagnitudeKnM2:1,controls:['unit-correlated-down','unit-correlated-up'],scope:'whole clipped field assignment hypothesis, signed unit normal pressure, not actual roof/heel demand'}}
export function readRoofNormalStudy(){const reverse=reverseApi.readReverseActionsSource(),source=read<RoofSource>(sourceFile),input=read<RoofInput>(inputFile);return {reverse,source,input,result:compileRoofNormalActions(source,input,reverse)}}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const out=(name:string,data:unknown)=>writeFileSync(new URL(name,import.meta.url),JSON.stringify(data,null,2)+'\n')
 if(process.argv.includes('--write-native')){
  const reverse=reverseApi.readReverseActionsSource(),source=readLiveRoofNormalSource(reverse),input=defaultRoofNormalInput(source,reverse),result=compileRoofNormalActions(source,input,reverse)
  out(sourceFile,source);out(inputFile,input);out(replayFile,result)
 }else{
  const {source,result}=readRoofNormalStudy()
  if(process.argv.includes('--native-check'))must(digest(readLiveRoofNormalSource())===digest(source),'Live native roof source changed')
  if(process.argv.includes('--check')||process.argv.includes('--native-check'))must(readFileSync(new URL(replayFile,import.meta.url),'utf8')===JSON.stringify(result,null,2)+'\n','Stale roof normal replay')
  else if(process.argv.includes('--write'))out(replayFile,result)
  else process.stdout.write(JSON.stringify(result,null,2)+'\n')
 }
}
