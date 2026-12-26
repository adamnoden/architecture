import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readSignedSource,readSignedGeometry,compileSignedPath,splitVertical,plateFacePressure} from './court-east-signed-path.mjs'
import {readUpperReverseSource,compileUpperReverse,upperFacePressure} from './court-east-upper-reverse.mjs'

const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v
const digest=v=>createHash('sha256').update(JSON.stringify(stable(v))).digest('hex')
const must=(v,msg)=>{if(!v)throw Error(msg)}
const near=(a,b)=>Math.abs(a-b)<1e-7
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>near(x,b[i]))
const add=(a,b)=>a.map((v,i)=>v+b[i])
const zero=()=>[0,0,0,0,0,0]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const point=(id,at,force,moment=[0,0,0])=>({id,atXYZMm:at,forceKn:force,momentKnm:moment})
export const shiftWrench=(p,about)=>[...p.forceKn,...add(p.momentKnm,cross(p.atXYZMm.map((v,i)=>(v-about[i])/1000),p.forceKn))]
const sumW=(ps,about=[0,0,0])=>ps.reduce((a,p)=>add(a,shiftWrench(p,about)),zero())
const row=(id,downKn,atXYMm)=>({id,downKn,atXYMm})
const vertical=(r,z)=>point(r.id,[...r.atXYMm,z],[0,0,-r.downKn])
const scale=(rs,k)=>rs.map(r=>row(r.id,r.downKn*k,r.atXYMm))
const rect=b=>[b[0],b[1],b[3],b[4]]
const centre=r=>[(r[0]+r[2])/2,(r[1]+r[3])/2]
const contains=(r,[x,y])=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3]
const finite=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
const assertBalance=(a,b,msg)=>{must(same(a,b),msg);return a.map((v,i)=>v-b[i])}

/** Exact separable nonnegative pressure witness on full/partial rectangular
 * contact. Not a compatible pressure law (material, bedding, rotations held). */
function axisPressure(a,b,e){
 const L=b-a,c=(a+b)/2,d=e-c
 if(!(L>0&&Math.abs(d)<L/2))return null
 if(Math.abs(d)<=L/6)return {extentMm:[a,b],shape:'linear',minPerMm:1/L-6*Math.abs(d)/L**2,maxPerMm:1/L+6*Math.abs(d)/L**2,centroidMm:c+d}
 const l=3*(L/2-Math.abs(d))
 return {extentMm:d>0?[b-l,b]:[a,a+l],shape:'triangular-partial',minPerMm:0,maxPerMm:2/l,centroidMm:d>0?b-l/3:a+l/3}
}
export function rectangularContact(rect,N,xy){
 must(finite(rect,4)&&finite(xy,2)&&Number.isFinite(N),'Invalid contact input')
 const px=axisPressure(rect[0],rect[2],xy[0]),py=axisPressure(rect[1],rect[3],xy[1])
 if(N===0)return {nonnegativeFiniteWitness:true,open:true,peakMpa:0,residual:[0,0,0],resistanceAccepted:false}
 if(N<0||!px||!py)return {nonnegativeFiniteWitness:false,reason:N<0?'tensile normal action':'resultant at/outside finite face',resistanceAccepted:false}
 return {nonnegativeFiniteWitness:true,axes:[px,py],peakMpa:N*1000*px.maxPerMm*py.maxPerMm,
  residual:assertBalance([N,N*px.centroidMm/1000,N*py.centroidMm/1000],[N,N*xy[0]/1000,N*xy[1]/1000],'Contact resultant lost'),resistanceAccepted:false}
}
/** A second, explicit finite patch witness on the net lower face. Four
 * interior corner patches entirely outside the swept hex box. Patch widths
 * adapt to the demanded resultant, which must be strictly interior. */
export function anchorPartialContact(g,N,xy,shift=[0,0]){
 const p=g.plate,R=g.nutCircumDiameter/2,play=(g.holeDiameter-g.rodDiameter)/2
 const exclusion=[g.axis[0]+shift[0]-R,g.axis[1]+shift[1]-R,g.axis[0]+shift[0]+R,g.axis[1]+shift[1]+R]
 must(finite(xy,2)&&finite(shift,2)&&Number.isFinite(N),'Invalid plate action')
 if(Math.hypot(...shift)>play+1e-9)return {nonnegativeFiniteWitness:false,resistanceAccepted:false}
 return cornerPatches(p,exclusion,N,xy)
}
function cornerPatches(p,exclusion,N,xy){
 if(N<=0||!contains(p,xy)||!(xy[0]>p[0]&&xy[0]<p[2]&&xy[1]>p[1]&&xy[1]<p[3]))return {nonnegativeFiniteWitness:false,resistanceAccepted:false}
 const d=Math.min((xy[0]-p[0]),(p[2]-xy[0]),(xy[1]-p[1]),(p[3]-xy[1]),exclusion[0]-p[0],p[2]-exclusion[2],exclusion[1]-p[1],p[3]-exclusion[3])/2
 if(!(d>0))return {nonnegativeFiniteWitness:false,resistanceAccepted:false}
 const X=[p[0]+d/2,p[2]-d/2],Y=[p[1]+d/2,p[3]-d/2],u=(xy[0]-X[0])/(X[1]-X[0]),v=(xy[1]-Y[0])/(Y[1]-Y[0])
 const patches=X.flatMap((x,i)=>Y.map((y,j)=>{const n=N*(i?u:1-u)*(j?v:1-v);return {box:[x-d/2,y-d/2,x+d/2,y+d/2],atXYMm:[x,y],normalKn:n,pressureMpa:n*1000/d**2}}))
 must(patches.every(a=>a.normalKn>=0&&(a.box[2]<=exclusion[0]||a.box[0]>=exclusion[2]||a.box[3]<=exclusion[1]||a.box[1]>=exclusion[3])),'Patch intersects swept nut or has tension')
 const w=patches.reduce((s,a)=>add(s,[a.normalKn,a.normalKn*a.atXYMm[0]/1000,a.normalKn*a.atXYMm[1]/1000]),[0,0,0])
 return {nonnegativeFiniteWitness:true,sweptHexBox:exclusion,patches,peakMpa:Math.max(...patches.map(a=>a.pressureMpa)),residual:assertBalance(w,[N,N*xy[0]/1000,N*xy[1]/1000],'Patch pressure lost first moment'),resistanceAccepted:false}
}

/** Source-fed, not a new live native compilation. The ordinary existing
 * native test independently checks the full /10 receipt and exact ledger. */
export function readReverseActionsSource(){
 const prior=readSignedSource(),geometry=readSignedGeometry(),signed=read('court-east-signed-path-replay.json')
 must(digest(compileSignedPath(prior,geometry))===digest(signed),'Stale prior signed replay')
 const native=read('steel-precast-upper-envelope-core.json'),garden=native.beamTransfers.find(v=>v.id==='portal-garden')
 const route=native.receivingPaths.find(v=>v.wallId==='outer-north'&&v.receiverId==='portal-garden'),wall=native.stock.walls.find(v=>v.id==='outer-north')
 must(garden&&route&&wall&&garden.variable.totalKn===0&&garden.elastic.fullMemberAcceptance===false,'Missing matched garden budget')
 const south=native.beamTransfers.find(v=>v.id==='portal-court')
 must(same(garden.elastic.service.supportPositionsMm,south.elastic.service.supportPositionsMm),'Garden axes no longer share court stock positions')
 const axes=signed.gravity.axesBeam,end=prior.restraint.source.portal.end,Y=(wall.rectXYXYMm[1]+wall.rectXYXYMm[3])/2,start=axes[0]-garden.elastic.service.supportPositionsMm[0],finish=end.steelContactXYXYMm[2]
 const steel=prior.restraint.source.portal.section.massKgM*(finish-start)*9.81/1e6
 const gardenRows=[row('retained north envelope parcel',route.permanentKn,route.permanentFirstMomentsKnm.map(m=>1000*m/route.permanentKn)),row('source UC selfweight',steel,[(start+finish)/2,Y])]
 must(near(gardenRows[0].atXYMm[1],Y)&&near(gardenRows.reduce((a,v)=>a+v.downKn,0),garden.permanent.totalKn)&&same(splitVertical(gardenRows,axes,['garden west','garden east']).map(r=>r.downKn),garden.permanent.reactionsKn),'Garden source reconstruction failed')
 const grid=prior.grid,r=prior.restraint,j=prior.joined,find=id=>grid.heads.find(v=>v.id===id)
 const triangle=[find('P30').xy,r.candidate.receiver.headCentreXYMm,find('P31').xy],plane=r.source.portal.steelBottomZMm
 const g=grid.girders['loggia-E'],receiver=r.checks.receiver
 const lowerTerritories=[receiver.existingP30Rect,receiver.proposedHeadRect,[g.datum-g.width/2,g.extent[0],g.datum+g.width/2,g.extent[1]],receiver.crossBeamPlan]
 const roofStation=read('north-loggia-seat-closure-inputs.json').sectionXMm
 // Use X7300 only as a coordinate at the transfer datum, not a deemed roof
 // heel or a gravity/wind lever reconstructed from the rejected raised C.
 must(roofStation>axes[0]&&roofStation<axes[1],'Comparison station no longer in span')
 const stations={'portal-court':[roofStation,end.reactionXYMm[1],r.source.portal.steelTopZMm],'portal-garden':[roofStation,Y,r.source.portal.steelTopZMm],'lower-grid':[...triangle[1],find('P37').capZ[1]]}
 const upperInput=read('court-east-upper-reverse-inputs.json'),upperReplay=read('court-east-upper-reverse-replay.json')
 must(digest(compileUpperReverse(readUpperReverseSource(),upperInput))===digest(upperReplay),'Stale upper capture receipt')
 must(upperReplay.checks.capture.positiveBothSignsGeometry===true,'Both upper signed captures must bind before comparison')
 return {prior,geometry,signed,gardenRows,stations,axes,plane,triangle,lowerTerritories,courtSeatRect:end.steelContactXYXYMm,
   sourceIdentity:digest({signed,garden,route,wall,stations,triangle,upperInput,upperReplay}),upperInput,upperReplay,
   boltCentroid:[0,1,2].map(i=>prior.priorMechanical.checks.upperWeb.boltCentres.reduce((n,v)=>n+v[i],0)/prior.priorMechanical.checks.upperWeb.boltCentres.length),
   rodFreeLengthMm:prior.priorMechanical.checks.movement.freeLengthMm,gridTop:find('P37').capZ[1]}
}
function requireCase(source,c){
 must(c&&c.kind==='correlated-interface-control','Actual coupled roof/grid demand unavailable: matched signed roof solver receipt required')
 must(typeof c.id==='string'&&c.id.length>0&&c.sourceIdentity===source.sourceIdentity,'Stale/anonymous correlated case')
 must(finite([c.gf,c.qf,c.tieKn],3)&&finite(c.tieMomentKnm,2)&&c.gf>0&&c.qf>=0&&Array.isArray(c.actions)&&c.actions.length===3,'Missing simultaneous actions')
 const ids=Object.keys(source.stations)
 for(const id of ids){
  const a=c.actions.find(a=>a.id===id)
  must(a&&a.caseId===c.id&&finite(a.atXYZMm,3)&&same(a.atXYZMm,source.stations[id])&&finite(a.forceKn,3)&&finite(a.momentKnm,3),'Unbound, asynchronous or malformed port '+id)
 }
 must(c.motion&&finite(c.motion.offsetXYMm,2)&&finite(c.motion.rotationRad,2)&&Number.isFinite(c.motion.bodyRiseMm),'Missing imposed movement control')
}
function portal(source,id,base,external,tie){
 const [wx,ex]=source.axes,Y=source.stations[id][1],z=source.plane,O=[wx,Y,z],L=(ex-wx)/1000
 const rows=splitVertical(base,source.axes,[id+'/west',id+'/east']),extra=[external,...(tie?[tie]:[])],w=sumW(extra,O)
 const e=w[4]/L,ns=[rows[0].downKn-w[2]-e,rows[1].downKn+e]
 const correctedFirstY=rows.reduce((s,r)=>s+r.downKn*(r.atXYMm[1]-Y)/1000,0)-w[3]
 // Freeze the known vertical line allocation; choose only a diagnostic
 // common transverse resultant shift, not compatible horizontal reactions.
 const total=ns[0]+ns[1]
 let by=rows.map((r,i)=>ns[i]*(r.atXYMm[1]-Y)/1000),dy=0
 if(Math.abs(total)>1e-10)dy=(correctedFirstY-by[0]-by[1])*1000/total
 else { // No finite compression state with zero total and nonzero bending;
        // retain residual as unresolved moment instead of silently dividing.
  dy=0
 }
 const allocated=rows.map((r,i)=>row(r.id,ns[i],[r.atXYMm[0],r.atXYMm[1]+dy]))
 const inW=sumW([...base.map(r=>vertical(r,source.stations[id][2])),...extra],O),out=allocated.map(r=>vertical(r,z))
 const normalW=sumW(out,O),remaining=inW.map((v,i)=>v-normalW[i])
 const residual=point(id+'/UNQUALIFIED horizontal+torsion/residual',O,remaining.slice(0,3),remaining.slice(3))
 const exact=assertBalance(inW,sumW([...out,residual],O),'Portal transfer loses wrench')
 const contact=id==='portal-court'?rectangularContact(source.courtSeatRect,allocated[1].downKn,allocated[1].atXYMm):null
 return {id,originXYZMm:O,seats:allocated,finiteCourtEastContact:contact,negativeSeatIds:allocated.filter(r=>r.downKn<0).map(r=>r.id),otherSeatsSignOnly:true,
   unresolvedWrenchBeforePlaceholderKnKnm:remaining,projectedNormalWrenchKnKnm:normalW,incomingWrenchKnKnm:inW,
   unresolvedPort:residual,unresolvedPortIsPhysicalExitOrReaction:false,wrenchResidual:exact,zeroTotalProjectionHeld:Math.abs(total)<1e-10,compressionOnlySeatProjection:allocated.every(r=>r.downKn>=0)&&(!contact||contact.nonnegativeFiniteWitness),
   compatibleRotationHorizontalTorsionOrOtherSeatContactAccepted:false}
}
function lowerMap(source,ps){
 const O=[...source.triangle[1],source.gridTop],w=sumW(ps,O),[a,b,c]=source.triangle.map(v=>[(v[0]-O[0])/1000,(v[1]-O[1])/1000])
 const N=-w[2],X=w[4],Y=-w[3],ab=[b[0]-a[0],b[1]-a[1]],ac=[c[0]-a[0],c[1]-a[1]],det=ab[0]*ac[1]-ab[1]*ac[0]
 must(det!==0,'Degenerate relocated lower triangle')
 const Xr=X-N*a[0],Yr=Y-N*a[1],nB=(Xr*ac[1]-Yr*ac[0])/det,nC=(ab[0]*Yr-ab[1]*Xr)/det,nA=N-nB-nC
 const heads=source.triangle.map((xy,i)=>row(['P30','P37-relocated','P31'][i],[nA,nB,nC][i],xy))
 const projected=heads.map(r=>vertical(r,source.gridTop)),normalW=sumW(projected,O),u=w.map((v,i)=>v-normalW[i])
 const residual=point('grid UNQUALIFIED horizontal/torsion',O,u.slice(0,3),u.slice(3)),exact=assertBalance(w,sumW([...projected,residual],O),'Lower allocation loses wrench')
 must(same(u.filter((_,i)=>[2,3,4].includes(i)),[0,0,0]),'Lower simple vertical projection lost normal action')
 return {originXYZMm:O,incomingWrenchKnKnm:w,heads,negativeHeadIds:heads.filter(h=>h.downKn<0).map(h=>h.id),unresolvedWrenchBeforePlaceholderKnKnm:u,projectedNormalWrenchKnKnm:normalW,unresolvedPort:residual,unresolvedPortIsPhysicalExitOrReaction:false,wrenchResidual:exact,compatibleGridOrSiteResistanceAccepted:false}
}
export function compareReverseActions(source,c){
 requireCase(source,c)
 const {gravity}=source.signed,T=c.tieKn,g=source.geometry,axis=g.axis,upperZ=T<0?source.prior.restraint.candidate.cleat.boxXYZXYZMm[2]:source.prior.restraint.candidate.cleat.boxXYZXYZMm[5]
 const lowerZ=T<0?g.plateZ[0]:g.plateZ[1],m=[...c.tieMomentKnm,0],upper=point('internal upper connector',[...axis,upperZ],[0,0,-T],m),lower=point('internal lower connector',[...axis,lowerZ],[0,0,T],m.map(v=>-v))
 const ext=id=>c.actions.find(a=>a.id===id)
 const cg=scale(gravity.revisedPortal,c.gf),gg=scale(source.gardenRows,c.gf),floor=[...scale(gravity.revisedP1,c.gf),...scale(gravity.retainedP1Q,c.qf)],stem=scale(gravity.selectedStem,c.gf)
 const cp=portal(source,'portal-court',cg,ext('portal-court'),upper),gp=portal(source,'portal-garden',gg,ext('portal-garden'))
 const f=splitVertical(floor,gravity.axesP1,['P1 loggia east','P1 service spine']),s=source.prior.joined
 const lowerRows=[cp.seats[1],f[0],...stem],lowerStockContained=lowerRows.every(r=>source.lowerTerritories.some(b=>contains(b,r.atXYMm)))&&source.lowerTerritories.some(b=>contains(b,axis))
 const lowerInput=[...lowerRows.map(r=>vertical(r,source.gridTop)),lower,ext('lower-grid')],grid=lowerMap(source,lowerInput)
 const exits=[cp.seats[0],...gp.seats,f[1]],allIn=[...cg.map(r=>vertical(r,source.stations['portal-court'][2])),...gg.map(r=>vertical(r,source.stations['portal-garden'][2])),...floor.map(r=>vertical(r,s.source.support.plankZMm[1])),...stem.map(r=>vertical(r,s.source.support.wallTopTrialZMm)),...c.actions]
 const projectedOut=[...exits.map(r=>vertical(r,source.gridTop)),...grid.heads.map(r=>vertical(r,source.gridTop))]
 const placeholders=[cp.unresolvedPort,gp.unresolvedPort,grid.unresolvedPort],allOut=[...projectedOut,...placeholders]
 const incoming=sumW(allIn),projected=sumW(projectedOut),unresolvedBefore=incoming.map((v,i)=>v-projected[i])
 const placeholderBalance=assertBalance(unresolvedBefore,sumW(placeholders),'Placeholder port does not match actual unresolved wrench')
 const residual=assertBalance(incoming,sumW(allOut),'Complete comparison loses force or moment'),tiePairResidual=assertBalance(sumW([upper,lower]),zero(),'Internal pair creates wrench')
 const stemContact=stem.map(r=>{const face=rect(s.candidate.seats.find(v=>v.id===r.id).box),d=s.candidate.relativeSettingMm,at=r.atXYMm
  return {id:r.id,nominal:rectangularContact(face,r.downKn,at),adverse:rectangularContact(face,r.downKn,[at[0]+d,at[1]]),
   independentCornerSettings:[-d,d].flatMap(dx=>[-d,d].map(dy=>({shiftMm:[dx,dy],contact:rectangularContact(face,r.downKn,[at[0]+dx,at[1]+dy])})))}})
 const movement=c.motion,rot=movement.rotationRad,offset=movement.offsetXYMm,collar=source.upperInput.collar,upperStock=source.prior.priorMechanical.candidate.upper,arm=source.prior.restraint.candidate.cleat.boxXYZXYZMm,neckHalfClearance=(upperStock.holeSquare-upperStock.bodySquare)/2,neckSweep=Math.max(...offset.map((v,i)=>Math.abs(v)+(arm[5]-arm[2])/2*Math.abs(Math.tan(rot[1-i]))))
 // .5 ± .25 stop means an imposed rise selecting one nominal stop alone
 // cannot determine force or guarantee closure over manufacturing tolerance.
 const stop=T<0?collar.axialGapMm:0,rotationFaceDifferentialMm=collar.squareMm/2*(Math.abs(Math.tan(rot[0]))+Math.abs(Math.tan(rot[1])))
 const axialMotion={...movement,bodyRiseNearNominalActiveStop:near(movement.bodyRiseMm,stop),neckEnvelopeFits:neckSweep<=neckHalfClearance,
  neckEnvelopeDemandMm:neckSweep,neckEnvelopeFitsIsNominalAlignedOnly:true,minimumShopKeyInsertionMarginMm:source.upperReplay.checks.capture.shopKeyInsertionMarginMm,
  alignedShopToleranceEnvelopeFits:neckSweep<=source.upperReplay.checks.capture.shopKeyInsertionMarginMm,unmodelledCombinedYawAndTiltHeld:true,rotationFaceDifferentialMm,allToleranceContactAndReleaseLawAccepted:false,rotationOrSlipLawAccepted:false,
  grossRodSlendernessFreeLengthOverRadius:source.rodFreeLengthMm/(g.rodDiameter/4),compressionStabilityAccepted:false}
 const N=Math.abs(T),freeCoupleWithoutNormal=T===0&&m.some(v=>v!==0),resultant=T===0?null:[axis[0]+1000*m[1]/T,axis[1]-1000*m[0]/T]
 // Equal/opposite connector torsors share the same eccentric normal line.
 const firstMomentsKnm=T===0?null:resultant.map((v,i)=>N*(v-axis[i])/1000)
 const plateContact=T===0?{openOrPreloadUnknown:true,unsupportedMomentWithoutNormal:freeCoupleWithoutNormal}:plateFacePressure(g,{unitKn:N,extraMomentKnm:firstMomentsKnm})
 const nominal=source.upperReplay.checks.contact.nominal,upperCells=nominal[T<0?'bottomCells':'topCells']
 const upperContact=T===0?{openOrPreloadUnknown:true,unsupportedMomentWithoutNormal:freeCoupleWithoutNormal}:upperFacePressure(upperCells,axis,N,firstMomentsKnm)
 const upperOuter=[Math.min(...upperCells.map(r=>r[0])),Math.min(...upperCells.map(r=>r[1])),Math.max(...upperCells.map(r=>r[2])),Math.max(...upperCells.map(r=>r[3]))]
 const cut=nominal.cut,collarHole=nominal.collarHole,cutBox=T<0?[Math.min(cut[0],collarHole[0]),Math.min(cut[1],collarHole[1]),Math.max(cut[2],collarHole[2]),Math.max(cut[3],collarHole[3])]:cut
 const upperPartial=T===0?{nonnegativeFiniteWitness:false,unsupportedMomentWithoutNormal:freeCoupleWithoutNormal}:cornerPatches(upperOuter,cutBox,N,resultant)
 if(upperPartial.nonnegativeFiniteWitness)must(upperPartial.patches.every(p=>upperCells.some(r=>contains(r,p.box.slice(0,2))&&contains(r,p.box.slice(2)))),'Upper partial patch outside actual finite face')
 const lowerPartial=T===0?{nonnegativeFiniteWitness:false,unsupportedMomentWithoutNormal:freeCoupleWithoutNormal}:anchorPartialContact(g,N,resultant)
 const normalContactComparison={resultantXYMm:resultant,firstMomentsKnm,upperPartial,lowerPartial,unsupportedMomentWithoutNormal:freeCoupleWithoutNormal,
  axialOnlyCompatibilityAccepted:false,nominalAlignedFacesOnly:true,simultaneousYawTiltAndPressureAccepted:false,normalContactGeometryPossible:T!==0&&upperPartial.nonnegativeFiniteWitness&&lowerPartial.nonnegativeFiniteWitness}
 return {id:c.id,scope:'paired portal and local grid interface controls + matched G/Q stock budgets; no actual roof/grid input or compatible solved displacement',
  control:c,controlIndependence:'T, connector moment and grid action are explicit independent chosen controls in the same scenario, not a response to or sign relationship inferred from roof pressure',
  portal:[cp,gp],floorSeats:f,stemContact,lowerStockContained,lower:grid,retainedOtherExits:exits,
  beforeUnqualifiedPlaceholders:{incomingWrenchKnKnm:incoming,projectedNormalAllocationWrenchKnKnm:projected,actualUnresolvedWrenchKnKnm:unresolvedBefore,
   placeholderAccountingResidual:placeholderBalance,allPhysicalExitsOrReactionsQualified:false,
   note:'Unresolved local obligations remain even if global vector sum cancels. Adding named placeholders checks algebra only; it cannot close a physical path.'},
  fullWrenchResidual:residual,fullWrenchResidualIsAccountingOnly:true,internalPairResidual:tiePairResidual,
  upperLocalConnectorWrench:shiftWrench(upper,source.boltCentroid),upperBoltCentroidXYZMm:source.boltCentroid,
  lowerLocalConnectorWrench:shiftWrench(lower,grid.originXYZMm),activePlateFace:T<0?'bottom':T>0?'top':'unknown/unloaded',plateContact,upperContact,normalContactComparison,axialMotion,
  actualCombinedDemandAccepted:false,fullSignedStructuralPathAccepted:false}
}
export function compileReverseActions(source,inputs){
 must(inputs.sourceIdentity===source.sourceIdentity,'Stale reverse action source identity')
 const comparisons=inputs.cases.map(c=>compareReverseActions(source,c)),g=source.geometry,axis=g.axis
 const addedCouple=0.025,linear=plateFacePressure(g,{extraMomentKnm:[addedCouple,0]}),partial=anchorPartialContact(g,1,[axis[0]+25,axis[1]])
 must(comparisons.some(c=>c.control.tieKn<0)&&comparisons.some(c=>c.control.tieKn>0),'Both connector signs required')
 return {schema:'str-court-east-reverse-actions/1',sourceIdentity:source.sourceIdentity,candidateIdentity:digest(inputs),priorSignedIdentity:digest(source.signed),stations:source.stations,
   comparisons,anchorPartialComparison:{unitKn:1,imposedXFirstMomentKnm:addedCouple,linear,finiteAlternative:partial,outsideReject:anchorPartialContact(g,1,[g.plate[2],axis[1]])},
   nativeGravityReceipt:source.signed.receipts.gravity,retainedUnrelated:source.signed.receipts.unrelated,
   holds:['actual matched simultaneous roof and grid actions, wall ownership and installed mass','all other whole-house cuts and weights; garden seat contact not solved','upper keyed body/collar weld, physical reverse thrust path, compression buckling and actual preload/slack/rotation law','lower plate contact/confinement, reinforcement development, retained dry interfaces and actual soil/site response'],
   actualDemandAvailable:false,structuralAcceptance:false,constructionReadiness:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const source=readReverseActionsSource(),inputs=read('court-east-reverse-actions-inputs.json'),out=new URL('court-east-reverse-actions-replay.json',import.meta.url)
 const result=compileReverseActions(source,inputs),bytes=JSON.stringify(result,null,2)+'\n'
 if(process.argv.includes('--check'))must(readFileSync(out,'utf8')===bytes,'Stale reverse action replay')
 else if(process.argv.includes('--write'))writeFileSync(out,bytes)
 else process.stdout.write(bytes)
}
