import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

// Independent equilibrium/contact witness: comparison geometry and same /10 stock
// budgets only. No old P30/P37 head reactions, roof proxy or resistance.
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v
const digest=v=>createHash('sha256').update(JSON.stringify(stable(v))).digest('hex')
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const near=(a,b,t=1e-7)=>Math.abs(a-b)<=t
const must=(condition,msg)=>{if(!condition)throw Error(msg)}
const rect=b=>[b[0],b[1],b[3],b[4]]
const centre=r=>[(r[0]+r[2])/2,(r[1]+r[3])/2]
const area=r=>(r[2]-r[0])*(r[3]-r[1])
const contains=(r,[x,y])=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3]
const inside=(a,b)=>contains(a,b.slice(0,2))&&contains(a,b.slice(2))
const row=(id,n,xy)=>({id,downKn:n,atXYMm:xy})
const sum=rows=>rows.reduce((s,r)=>[s[0]+r.downKn,s[1]+r.downKn*r.atXYMm[0]/1000,s[2]+r.downKn*r.atXYMm[1]/1000],[0,0,0])
const fmm=o=>[o.forceKn,...o.firstMomentsKnm]
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>near(v,b[i]))
const equal=(a,b,msg)=>must(same(a,b),msg)
const scale=(rows,k)=>rows.map(r=>({...r,downKn:r.downKn*k}))
const residual=(a,b)=>a.map((v,i)=>v-b[i])
const point=(id,force,xyz)=>({id,forceKn:force,atXYZMm:xyz})
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const wrench=(p,about)=>[...p.forceKn,...cross(p.atXYZMm.map((v,i)=>(v-about[i])/1000),p.forceKn)]
const sumW=(ps,about=[0,0,0])=>ps.reduce((a,p)=>a.map((v,i)=>v+wrench(p,about)[i]),[0,0,0,0,0,0])
const vertical=(r,z)=>point(r.id,[0,0,-r.downKn],[...r.atXYMm,z])

/** Exact source /10 summary agrees with full joined replay and its native source
 * digests. The joined adapter independently recompiles the native case. Reject a
 * stale receipt instead of guessing a latest portal reaction. */
export function readSignedSource(){
 const joined=read('court-east-joined-base-replay.json'),restraint=read('court-east-restraint-replay.json'),
  priorMechanical=read('court-east-mechanical-replay.json'),native=read('steel-precast-upper-envelope-core.json'),
  grid=read('current-house-grid.json'),ground=read('steel-precast-ground-cut.json')
 must(digest(native.source)===digest(joined.source.basis)&&digest(native.source)===digest(restraint.source.basis),'Not the matched /10 native case')
 must(digest(joined.source)===joined.candidate.sourceIdentity&&digest(joined.candidate)===joined.revision&&digest(restraint)===joined.candidate.previousComparisonIdentity,'Stale joined source')
 must(digest(restraint.candidate)===restraint.revision&&digest(restraint.source)===restraint.candidate.sourceIdentity&&digest(read('court-east-restraint-inputs.json'))===restraint.revision,'Stale restraint source')
 must(digest(read('court-east-joined-base-inputs.json'))===joined.revision,'Stale joined candidate')
 must(digest(priorMechanical.candidate)===priorMechanical.revision&&digest(read('court-east-mechanical-inputs.json'))===priorMechanical.revision&&
  priorMechanical.source.priorRevision===restraint.revision&&digest(priorMechanical.source.basis)===digest(native.source)&&
  priorMechanical.source.joinedSourceIdentity===digest(joined.source)&&priorMechanical.source.joinedInputIdentity===joined.revision,
  'Stale mechanical prior source, case or input identity')

 must(digest(grid.heads)===digest(restraint.source.lower.heads)&&digest(grid.girders['loggia-E'])===digest(restraint.source.lower.loggiaGirder),'Stale lower grid')
 for(const [p,h] of Object.entries(native.source.files))must(blob(readFileSync(new URL('../../../'+p,import.meta.url)))===h,'Stale native blob: '+p)
 must(ground.result.physicalLowerWallTransferQualified===false&&ground.result.completeHouseProof===false,'Unexpected ground cut scope')
 const beam=native.beamTransfers.find(v=>v.id==='portal-court'),p1=native.floorProducts.find(v=>v.id==='east-gallery-north/P1')
 must(beam&&p1&&!beam.elastic.fullMemberAcceptance&&!p1.productPrestressShearAndResistanceAccepted,'Missing source member comparison')
 return {joined,restraint,priorMechanical,beam,p1,settings:native.settings,grid,
  exactNativeSummaryIdentity:digest(native),groundCutScope:ground.result.scope,groundCutSourceCase:ground.source.caseDigest,
  groundTransferAccepted:false,retainedControl:joined.receipts.find(v=>v.stage==='unrelated-source-unit')}
}
/** Project every signed origin to both fixed X axes, retaining that
 * origin's own Y. Then aggregate each finite seat's two first moments.
 * No stiffness model or biaxial bed law is implied by this allocation. */
export function splitVertical(rows,axes,ids){
 must(axes[1]>axes[0],'Degenerate vertical comparison')
 const bySeat=[[],[]]
 for(const r of rows){
  const east=r.downKn*(r.atXYMm[0]-axes[0])/(axes[1]-axes[0])
  bySeat[0].push(row(r.id,r.downKn-east,[axes[0],r.atXYMm[1]]))
  bySeat[1].push(row(r.id,east,[axes[1],r.atXYMm[1]]))
 }
 const result=bySeat.map((rs,i)=>{
  const [n,,my]=sum(rs)
  must(Math.abs(n)>1e-10,'Zero seat force requires an explicit independent couple')
  return row(ids[i],n,[axes[i],my*1000/n])
 })
 equal(sum(rows),sum(result),'Force or first moment lost')
 return result
}
export function rebaseGravity(src){
 const {joined:j,restraint:r,beam,p1,settings}=src,a=j.checks.allocation,k=j.checks.equilibrium
 const old=id=>a.dueToPreviousReceivers.find(v=>v.receiverIds.length===1&&v.receiverIds[0]===id)
 const selected=id=>{const v=k.reactions.find(v=>v.id===id);return row(id,v.forceKn,v.atXYMm)}
 const W=selected('west'),E=selected('east'),S=selected('south'),N=selected('north')
 equal(sum([W,E,S,N]),fmm(k.result),'Joined selected forces not conserved')
 equal(a.dueToPreviousReceivers.reduce((s,v)=>s.map((n,i)=>n+fmm(v.selected)[i]),[0,0,0]),fmm(k.result),'Old withdrawal/action mismatch')
 const portal=r.source.portal,end=portal.end,host=r.source.floor.host,axesBeam=beam.elastic.service.supportPositionsMm
 const start=end.reactionXYMm[0]-axesBeam[1],eastX=end.reactionXYMm[0],westX=start+axesBeam[0]
 const py=end.reactionXYMm[1],finishX=end.steelContactXYXYMm[2],steelG=portal.section.massKgM*(finishX-start)*9.81/1e6
 const oldPortal=old('portal-court'),portalStock=[
  row('retained portal wall envelope',oldPortal.retainedFromTheseFourRoots.forceKn,oldPortal.retainedFromTheseFourRoots.atXYMm),
  row('source UC selfweight',steelG,[(start+finishX)/2,py])]
 // Recover original force and BOTH first moments independently, old /10 axial
 // reaction distribution only verifies the X projection; no transverse couple borrowed.
 const oldPortalRows=[...portalStock,row('WITHDRAWN old portal wall parcel',oldPortal.selected.forceKn,oldPortal.selected.atXYMm)]
 const oldPortalExpected=[beam.permanent.totalKn,beam.permanent.reactionsKn[0]*westX/1000+beam.permanent.reactionsKn[1]*eastX/1000,beam.permanent.totalKn*py/1000]
 equal(sum(oldPortalRows),oldPortalExpected,'Native beam force and moments cannot be reconstructed')
 must(beam.variable.totalKn===0,'Unbound variable portal stock')
 const portalG=[...portalStock,W]
 const oldP1=old(host.id),hostCent=centre(host.rect),A=area(host.rect)/1e6
 const concreteWeight=settings.layout.solidConcreteWeightKnM3,thick=r.source.floor.plankZMm[1]-r.source.floor.plankZMm[0]
 must(host.type==='solid-precast'&&settings.plankDepthMm===thick&&oldP1.retainedFromTheseFourRoots.forceKn===0,'P1 source ownership mismatch')
 const floorG=A*(thick/1000*concreteWeight+settings.finishLoadKnM2)
 const oldP1Rows=[row('source P1 concrete and finish budget',floorG,hostCent),row('WITHDRAWN old P1 wall parcel',oldP1.selected.forceKn,oldP1.selected.atXYMm)]
 const axesP1=host.bearings.map(v=>v.centreMm)
 const oldP1Split=splitVertical(oldP1Rows,axesP1,['left','right'])
 equal(oldP1Split.map(v=>v.downKn),p1.permanent.reactionsKn,'Native P1 X projection does not reconstruct')
 must(near(sum(oldP1Rows)[0],p1.permanent.totalKn),'Native P1 source gravity does not reconstruct')
 // Actual old opening and trough: remove solid once (through cut + trough-only
 // remainder), retain finish/variable budget until actual replacement is reissued.
 const opening=r.candidate.opening.rectXYXYMm,trough=r.candidate.trough.rectXYXYMm
 must(inside(host.rect,opening)&&inside(host.rect,trough)&&inside(trough,opening),'Unsupported overlapping floor cut')
 const depth=r.candidate.trough.depthMm
 const removedFull=area(opening)*thick/1e9,removedTrough=area(trough)*depth/1e9,removedOverlap=area(opening)*depth/1e9
 const removed=[row('remove P1 opening',-removedFull*concreteWeight,centre(opening)),row('remove P1 trough',-removedTrough*concreteWeight,centre(trough)),row('return overlapping cut once',removedOverlap*concreteWeight,centre(opening))]
 const p1G=[row('source P1 concrete and finish budget',floorG,hostCent),...removed,E]
 const p1Q=[row('source P1 variable budget retained',A*settings.imposedLoadKnM2,hostCent)]
 must(near(sum(p1Q)[0],p1.variable.totalKn),'Native floor Q mismatch')
 equal(splitVertical(p1Q,axesP1,['left','right']).map(v=>v.downKn),p1.variable.reactionsKn,'Native floor variable projection mismatch')
 const originalLocalComponents=[...oldPortalRows,...oldP1Rows],revisedComponents=[...portalG,...p1G,S,N]
 // Other 4 selected origin withdrawals occur outside original beam/P1; account
 // their exact wrench so that the new transferred mass is not added twice.
 const elsewhere=a.dueToPreviousReceivers.filter(v=>!['portal-court',host.id].includes(v.receiverIds[0])).map(v=>row('WITHDRAWN '+v.receiverIds.join('+'),v.selected.forceKn,v.selected.atXYMm))
 equal(sum([...originalLocalComponents,...elsewhere,...removed]),sum(revisedComponents),'Local inventory/other route withdrawals not conserved')
 return {scope:'matched source stock G plus retained Q budget; member reaction comparisons with per-origin preserved Y; actual section, compatible pressure, hardware mass/finish and roof not solved',
  originalPortal:oldPortalRows,revisedPortal:portalG,originalP1:oldP1Rows,revisedP1:p1G,retainedP1Q:p1Q,elsewhereWithdrawals:elsewhere,selectedStem:[S,N],axesBeam:[westX,eastX],axesP1,
  removedSolidM3:removedFull+removedTrough-removedOverlap,removedSolidKn:-sum(removed)[0],sourceLedgerResidual:residual(sum([...originalLocalComponents,...elsewhere,...removed]),sum(revisedComponents)),
  portalGResult:splitVertical(portalG,[westX,eastX],['portal west','portal east']),p1GResult:splitVertical(p1G,axesP1,['P1 left/loggia east','P1 right/service spine']),
  sourceGQFactors:[settings.permanentFactor,settings.variableFactor],
  missingWeightAndActions:['actual disjoint joined core at owner 2.75 ceiling/selected upper wall height','joined collector/feet, fitted dry bedding, cleat, segmented tie, dual nuts and plate','actual changed trimmer/cage, ground/shaft cut and concrete/finish reinstatement','rest of native floor, roof, lower wall and grid weights/reactions; outside these local cuts','actual roof, wind, movements, release and source-ground compatibility'],
  fullNativeLoadLedgerReissued:false,completeGravityAccepted:false}
}
/** Three vertical reaction axes give a unique STATIC allocation under that
 * imposed boundary, not a prediction of continuous grid stiffness/soil. */
export function mapTriangle(rows,axis){
 const [a,b,c]=axis,ab=[b[0]-a[0],b[1]-a[1]],ac=[c[0]-a[0],c[1]-a[1]],det=ab[0]*ac[1]-ab[1]*ac[0]
 must(det!==0,'Degenerate lower receiver triangle')
 const result=[0,0,0],perAction=[]
 for(const r of rows){const u=r.atXYMm[0]-a[0],v=r.atXYMm[1]-a[1],wB=(u*ac[1]-v*ac[0])/det,wC=(ab[0]*v-ab[1]*u)/det,weights=[1-wB-wC,wB,wC]
  const n=weights.map(v=>v*r.downKn);n.forEach((v,i)=>result[i]+=v);perAction.push({id:r.id,weights,downKn:n})}
 const rs=axis.map((v,i)=>row(['P30','P37-relocated','P31'][i],result[i],v))
 equal(sum(rs),sum(rows),'Lower port lost sign or moment')
 return {heads:rs,perAction,residual:residual(sum(rs),sum(rows)),siteResistanceAccepted:false,compatibleGridResponseAccepted:false}
}
export function checkSignedActions(src,gravity,geometry,T,gf=1,qf=1){
 must([T,gf,qf].every(Number.isFinite)&&gf>0&&qf>=0,'Invalid comparison actions')
 const {restraint:r,grid,joined:j}=src,axis=r.candidate.tie.axisXYMm
 const tieUpper=row('upper tie action on portal',T,axis),tieLower=row('lower equal/opposite tie action',-T,axis)
 // T positive means tensile connector, upper flange loaded down, lower
 // captive nut upward. T negative is an intentionally REJECTED global route.
 const portal=[...scale(gravity.revisedPortal,gf),tieUpper]
 const p1=[...scale(gravity.revisedP1,gf),...scale(gravity.retainedP1Q,qf)]
 const p=splitVertical(portal,gravity.axesBeam,['portal west exit','portal east']),f=splitVertical(p1,gravity.axesP1,['P1 loggia east','P1 service spine exit'])
 const lower=[p[1],f[0],...scale(gravity.selectedStem,gf),tieLower],exits=[p[0],f[1]]
 const g=grid.girders['loggia-E'],grect=[g.datum-g.width/2,g.extent[0],g.datum+g.width/2,g.extent[1]],receiver=r.checks.receiver
 const lowerStock=[receiver.existingP30Rect,receiver.proposedHeadRect,grect,receiver.crossBeamPlan]
 must(lower.every(v=>lowerStock.some(b=>contains(b,v.atXYMm))),'Lower point leaves source concrete territories')
 const find=id=>grid.heads.find(h=>h.id===id),triangle=[find('P30').xy,r.candidate.receiver.headCentreXYMm,find('P31').xy]
 const mapped=mapTriangle(lower,triangle),lowerAbout=[...triangle[1],find('P37').capZ[0]]
 const plateZ=T>=0?geometry.plateZ[1]:geometry.plateZ[0],upperZ=r.candidate.cleat.boxXYZXYZMm[5]
 const sourceW=sumW([...portal.map(v=>vertical(v,upperZ)),...p1.map(v=>vertical(v,j.source.support.plankZMm[1])),...scale(gravity.selectedStem,gf).map(v=>vertical(v,j.source.support.wallTopTrialZMm)),vertical(tieLower,plateZ)])
 const mappedW=sumW([...mapped.heads.map(v=>vertical(v,lowerAbout[2])),...exits.map(v=>vertical(v,lowerAbout[2]))])
 equal(sourceW,mappedW,'Complete comparison loses signed wrench at exits')
 const tiePair=[vertical(tieUpper,upperZ),vertical(tieLower,plateZ)]
 equal(sumW(tiePair),[0,0,0,0,0,0],'Internal tension pair created external wrench')
 const lowerW=sumW(lower.map(v=>vertical(v,v.id===tieLower.id?plateZ:-180)),lowerAbout)
 const bolts=src.priorMechanical.checks.upperWeb,cheeks=src.priorMechanical.candidate.cheeks
 const expectedCentres=cheeks.boltX.flatMap(x=>cheeks.boltZ.map(z=>[x,axis[1],z]))
 must(digest(expectedCentres)===digest(bolts.boltCentres),'Actual bolt locations do not rebind mechanical source')
 const boltCentroid=[0,1,2].map(i=>expectedCentres.reduce((n,v)=>n+v[i],0)/expectedCentres.length)
 const upperW=wrench(vertical(tieUpper,upperZ),boltCentroid),localAnchorW=wrench(vertical(tieLower,plateZ),lowerAbout)
 return {TensionParameterKn:T,Gfactor:gf,Qfactor:qf,scope:'simultaneous matched /10 budget plus internally balanced signed tie parameter; no external roof action or prescribed preload',
  portalSeats:p,p1Seats:f,retainedOtherExits:exits,lowerActions:lower,lowerAboutXYZMm:lowerAbout,lowerIncomingWrenchKnKnm:lowerW,
  upperConnectorWrenchAtFastenerCentroidKnKnm:upperW,localAnchorWrenchAtP37CutKnKnm:localAnchorW,
  lowerIdealAllocation:mapped,completeSignedWrenchResidual:residual(sourceW,mappedW),
  upperTensionContactDirectionPossible:T>=0,lowerOpposedNutContactDirectionPossible:geometry.opposedNuts===true,
  portalNegativeSeatIds:p.filter(v=>v.downKn<0).map(v=>v.id),negativeHeadIds:mapped.heads.filter(v=>v.downKn<0).map(v=>v.id),
  completeSignedJointPathAccepted:false,actualSimultaneousRoofAndGroundActionAccepted:false}
}
/** Linear pressure checks exact symmetry and movable nut centroid. Exclude
 * complete regular hex envelope from each selected concrete contact face,
 * not hole again; real bolt/nut/contact/confinement remain unselected. */
export function plateFacePressure(geometry,{shift=[0,0],extraMomentKnm=[0,0],unitKn=1}={}){
 const p=geometry.plate,cent=centre(p),w=p[2]-p[0],h=p[3]-p[1],R=geometry.nutCircumDiameter/2
 const axis=geometry.axis,load=[axis[0]+shift[0],axis[1]+shift[1]],local=load.map((v,i)=>v-cent[i])
 const play=(geometry.holeDiameter-geometry.rodDiameter)/2
 const Ahex=3*Math.sqrt(3)/2*R*R,Agross=w*h,A=Agross-Ahex
 must(A>0&&unitKn>0,'No plate contact domain')
 const feasible=Math.hypot(...shift)<=play+1e-9&&GeometryContainsNut(p,load,R)&&Math.hypot(axis[0]-cent[0]+shift[0],axis[1]-cent[1]+shift[1])<Math.max(w,h)
 const cg=local.map(v=>-Ahex/A*v),Ihex=5*Math.sqrt(3)/16*R**4
 const Ixx=Agross*w*w/12-Ihex-Ahex*local[0]**2-A*cg[0]**2
 const Iyy=Agross*h*h/12-Ihex-Ahex*local[1]**2-A*cg[1]**2
 const Ixy=-Ahex*local[0]*local[1]-A*cg[0]*cg[1],det=Ixx*Iyy-Ixy*Ixy
 must(det>0,'Degenerate net section')
 // extraMomentKnm are the two first moments in X,Y, not textbook moment
 // axes. Contact pressure magnitude on the active face is nonnegative.
 const rhs=local.map((v,i)=>(v-cg[i])*unitKn*1000+extraMomentKnm[i]*1e6)
 const a=(rhs[0]*Iyy-rhs[1]*Ixy)/det,b=(rhs[1]*Ixx-rhs[0]*Ixy)/det
 const corners=[-w/2,w/2].flatMap(x=>[-h/2,h/2].map(y=>unitKn*1000/A+a*(x-cg[0])+b*(y-cg[1])))
 return {netConcreteFaceAreaMm2:A,idealNutFaceUpperBoundMm2:Ahex-Math.PI*(geometry.holeDiameter/2)**2,centroidXYMm:cent.map((v,i)=>v+cg[i]),
  axisPlayMm:play,relativeOffsetMm:shift,netSecondMomentsMm4:[Ixx,Iyy,Ixy],cornerMpa:corners,minimumMpa:Math.min(...corners),maximumMpa:Math.max(...corners),
  finiteFaceFit:feasible,fullFaceCompressionComparison:feasible&&Math.min(...corners)>=0,
  exactForceAndFirstMomentResidual:residual([unitKn*1000,a*Ixx+b*Ixy,a*Ixy+b*Iyy],[unitKn*1000,...rhs]),
  compressionAndLocalBearingResistanceAccepted:false}
}
function GeometryContainsNut(p,axis,R){return inside(p,[axis[0]-R,axis[1]-R,axis[0]+R,axis[1]+R])}
export function stemPartialBearing(src){
 const j=src.joined,r=j.checks.equilibrium.reactions.find(v=>v.id==='south'),s=rect(j.candidate.seats.find(v=>v.id==='south').box)
 const pressure=dx=>{const e=s[2]-r.atXYMm[0]-dx,len=3*e
  must(len>0&&len<=s[2]-s[0],'No supported triangular partial contact')
  return {shiftTowardEastMm:dx,loadedLengthMm:len,peakMpa:2*r.forceKn*1000/(len*(s[3]-s[1])),forceKn:r.forceKn,centroidX:s[2]-len/3}}
 return {nominal:pressure(0),adverse:pressure(j.candidate.relativeSettingMm),actualResistanceAccepted:false}
}
export function lowerReceiverBound(src,geometry){
 const {restraint:r,grid,joined:j}=src,cap=r.checks.receiver.proposedHeadRect,p37=grid.heads.find(h=>h.id==='P37')
 const bottom=p37.capZ[0],top=p37.capZ[1],margin=Math.min(geometry.plate[0]-cap[0],geometry.plate[1]-cap[1],cap[2]-geometry.plate[2],cap[3]-geometry.plate[3])
 const oldLow=grid.crossBeams['low-tie-8050'],rear=grid.crossBeams['rear-E'],newCross=r.checks.receiver.shiftedCrossBeam
 const zOverlap=Math.min(oldLow.z[1],newCross.z[1])-Math.max(oldLow.z[0],newCross.z[0])
 const soil=[...grid.heads].filter(h=>['P30','P31','P37'].includes(h.id)).map(h=>({id:h.id,siteResistance:h.siteResistance}))
 const lowerDuctZ=geometry.lowerDuct?.[2]??null
 return {positivePlateToCommonConcreteGeometricReservation:inside(cap,geometry.plate)&&geometry.plateZ[0]>bottom&&geometry.plateZ[1]<top,
  opposedCaptureGeometricReservation:geometry.opposedNuts,plateCapEdgeMarginMm:margin,plateCapMarginAfterOpposing20Mm:margin-20,
  lowerDuctToUpperNutMm:lowerDuctZ===null?null:lowerDuctZ-geometry.upperNut[5],
  lowerNutToCapBottomMm:geometry.lowerNut?geometry.lowerNut[2]-bottom:null,
  lowerWall:j.source.support.wallRect,lowerWallOpeningRanges:j.source.support.wallOpeningRangesMm,
  westLowTie:oldLow,eastCommonCrossBeam:newCross,rearEastArm:rear,
  straightHorizontalOverlapDepthMm:zOverlap,h20Cover40TrialDepthMm:20+2*40,nominalStraightBarDeficitMm:20+2*40-zOverlap,
  lowerGridConnectionAccepted:false,lowerMasonryDryDpcTransferAccepted:false,
  shaftDevelopmentAccepted:false,siteResistances:soil,siteResistanceAccepted:false}
}
/** Source-fed pure kernel: contact changes alter contact result/digest only;
 * a plate edit cannot mutate the unrelated gravity source-control receipt. */
export function compileSignedPath(src,geometry){
 must(same(geometry.axis,src.restraint.candidate.tie.axisXYMm),'New tie axis must rebind upper and lower routes')
 const gravity=rebaseGravity(src),gq=gravity.sourceGQFactors
 const models=[checkSignedActions(src,gravity,geometry,0),checkSignedActions(src,gravity,geometry,1),
  checkSignedActions(src,gravity,geometry,-1),checkSignedActions(src,gravity,geometry,0,...gq),checkSignedActions(src,gravity,geometry,1,...gq)]
 const base=models[0],unit=models[1],coef=unit.lowerIdealAllocation.heads.map((h,i)=>h.downKn-base.lowerIdealAllocation.heads[i].downKn)
 const headAffine=coef.map((v,i)=>({id:base.lowerIdealAllocation.heads[i].id,interceptKn:base.lowerIdealAllocation.heads[i].downKn,perUnitTension:v,zeroTensionParameterKn:v<0?-base.lowerIdealAllocation.heads[i].downKn/v:null}))
 const pnom=plateFacePressure(geometry),rad=pnom.axisPlayMm
 const play=[0,90,180,270].map(deg=>plateFacePressure(geometry,{shift:[rad*Math.cos(deg*Math.PI/180),rad*Math.sin(deg*Math.PI/180)]}))
 // Certified conservative bound for all radial offsets inside the shop pilot:
 // ||I^-1|| <= 1/lambdaLower, including moving excluded hex and centroid.
 const centreOffset=Math.hypot(...geometry.axis.map((v,i)=>v-centre(geometry.plate)[i]))+rad
 const w=geometry.plate[2]-geometry.plate[0],h=geometry.plate[3]-geometry.plate[1]
 const Ah=3*Math.sqrt(3)/2*(geometry.nutCircumDiameter/2)**2,A=pnom.netConcreteFaceAreaMm2,cg=Ah/A*centreOffset
 const lambdaLower=w*h*Math.min(w*w,h*h)/12-(5*Math.sqrt(3)/16*(geometry.nutCircumDiameter/2)**4)-Ah*centreOffset**2-A*cg**2
 must(lambdaLower>0,'Degenerate adverse plate section')
 const pressureDeviation=1000*(centreOffset+cg)*(Math.hypot(w/2,h/2)+cg)/lambdaLower
 const minAnyDirection=1000/A-pressureDeviation
 const plate={bothFaces:geometry.opposedNuts,nominal:pnom,axisPlayCases:play,allRadialPlayPressureLowerBoundMpa:minAnyDirection,
  allRadialPlayLinearCompression:minAnyDirection>0,rejectIndependent20:plateFacePressure(geometry,{shift:[20,0]}),rejectAddedCouple:plateFacePressure(geometry,{extraMomentKnm:[0.025,0]}),
  geometryOnly:true,loadIntroductionAndCageResistanceAccepted:false}
 return {schema:'str-court-east-signed-path/1',basis:{nativeCase:src.joined.source.basis.caseDigest,exactNativeSummaryIdentity:src.exactNativeSummaryIdentity,joinedIdentity:digest(src.joined),geometryIdentity:digest(geometry),scope:src.groundCutScope},
  geometry,gravity,stemPartial:stemPartialBearing(src),anchorPressure:plate,lowerReceiver:lowerReceiverBound(src,geometry),simultaneousComparison:models,headAffine,
  receipts:{gravity:digest(gravity),anchor:digest({geometry,plate}),signed:digest({geometry,models}),unrelated:src.retainedControl},
  holds:['actual joined bearing pressure/stiffness, physical core ownership and section masses','upper capture flange has no positive reverse/thrust stop or verified slack/release law','actual roof action/movement and lateral/rotation, cleat/web/anchor resistance and installed release','grid cage development and signed compatibility through masonry/DPC, head/site resistance'],
  structuralAcceptance:false,constructionReadiness:false}
}

export function readSignedGeometry(){
 const layout=read('court-east-anchor-cage-layout.json'),a=layout.anchor,axis=a.axisXYMm
 must(layout.schema==='str-court-east-anchor-cage-layout/1'&&a.plateBoxXYZXYZMm.length===6,'Missing exact cage geometry')
 const plate=a.plateBoxXYZXYZMm,upper=a.upperNutBoxXYZXYZMm,lower=a.lowerNutBoxXYZXYZMm
 const shape=rect(plate),pZ=[plate[2],plate[5]]
 const opposedNuts=Array.isArray(upper)&&Array.isArray(lower)&&near(upper[2],pZ[1])&&near(lower[5],pZ[0])&&
  inside(shape,rect(upper))&&inside(shape,rect(lower))&&a.rodZMm[0]<lower[2]&&a.rodZMm[1]>upper[5]&&
  same(centre(rect(upper)),axis)&&same(centre(rect(lower)),axis)
 return {axis,plate:shape,plateZ:pZ,nutCircumDiameter:a.nutCircumscribedDiameterMm,holeDiameter:a.plateHoleDiameterMm,rodDiameter:a.rodDiameterMm,
  opposedNuts,upperNut:upper,lowerNut:lower,rodZMm:a.rodZMm,lowerDuct:a.lowerDuctBoxXYZXYZMm,upperDuct:a.upperDuctBoxXYZXYZMm,layoutIdentity:digest(layout)}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const result=compileSignedPath(readSignedSource(),readSignedGeometry()),bytes=JSON.stringify(result,null,2)+'\n',out=new URL('court-east-signed-path-replay.json',import.meta.url)
 if(process.argv.includes('--check'))must(readFileSync(out,'utf8')===bytes,'Stale signed-path source/cage replay')
 else if(process.argv.includes('--write'))writeFileSync(out,bytes)
 else process.stdout.write(bytes)
}
