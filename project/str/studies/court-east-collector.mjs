/** G121 local reversible north collector; geometrical stock compare only, not adoption. */
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {readReverseActionsSource,compareReverseActions} from './court-east-reverse-actions.mjs'
const here=new URL('.',import.meta.url), read=n=>JSON.parse(readFileSync(new URL(n,here),'utf8'))
const canonical=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]))
const digest=x=>createHash('sha256').update(JSON.stringify(canonical(x))).digest('hex')
const must=(x,msg)=>{if(!x)throw Error(msg)}
const finite=x=>typeof x==='number'&&Number.isFinite(x)
const range=(a,b)=>a<b?[a,b]:[b,a]
const box=(x,y,z)=>[x[0],y[0],z[0],x[1],y[1],z[1]]
const plan=b=>[b[0],b[1],b[3],b[4]]
const expand=(r,d)=>[r[0]-d,r[1]-d,r[2]+d,r[3]+d]
const containment=(outer,inner)=>Math.min(inner[0]-outer[0],inner[1]-outer[1],outer[2]-inner[2],outer[3]-inner[3])
const sep=(a,b)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3])
const centre=(a,b)=>(a+b)/2, centre3=b=>[0,1,2].map(i=>(b[i]+b[i+3])/2)
const vol=b=>(b[3]-b[0])*(b[4]-b[1])*(b[5]-b[2])
const smooth=n=>Math.abs(n)<1e-10?0:n
export function readCollectorSource(){
 const native=read('court-east-positive-native-source.json'), roof=read('court-east-roof-normal-actions-source.json'), roofActions=read('court-east-roof-normal-actions-replay.json')
 const welded=read('current-house-welded-network.json'), heel=read('current-house-welded-heel.json')
 const mechanical=read('court-east-mechanical-replay.json').checks.upperWeb, joined=read('court-east-joined-base-inputs.json'), base=read('court-east-restraint-replay.json'), had=read('../../had/studies/open-north-loggia.json'), mat=read('../../mat/studies/ordinary-eave-joined.json')
 must(native.basis.caseDigest===roof.basis.caseDigest&&base.source.basis.caseDigest===native.basis.caseDigest,'Native G120 receipts disagree')
 const railProfile=welded.individualTieRail, frameAxes=welded.ordinaryStations, h=heel.node.ordinary
 const offsets=h.railBoundsY.map(([a,b])=>centre(a,b)).sort((a,b)=>a-b)
 const rail={centresX:frameAxes.flatMap(x=>offsets.map(o=>x+o)),centreZ:h.tieCentre,width:railProfile.B,depth:railProfile.H,wall:railProfile.t,grossArea:railProfile.A}
 const [court,garden]=roof.portalGeometry.map(p=>p.wallFacesYMm)
 const upperCeiling=native.geometry.firstFfl+base.candidate.ownerIntent.upperCeilingMm, ceilingTop=had.roofDevelopment.protectedCeiling.top
 must(upperCeiling===6550&&ceilingTop===6620,'Prior ceiling representation changed; explicitly reenter MAT')
 return {schema:'str-court-east-collector-source/1',native,roof:roof.roof,roofActions,joined,rail,mechanical,portalSection:base.source.portal.section,ceiling:{finishZ:upperCeiling,topZ:ceilingTop},wallCoreFaces:{court,garden},ownerFirstFfl:native.geometry.firstFfl,had:{firstFfl:had.sections.firstFFL,wallStock:had.upperWalls.map(w=>({id:w.id,a:w.a,b:w.b,core:w.structuralCore})),roofDevelopment:had.roofDevelopment},mat:{qZ:mat.sections.clearBay.warmAirPolylineQZ,gutterWorldY:mat.cold.gutterWorldY},inheritedNativeIdentity:native.identity,inheritedGravity:roofActions.receipts.nativeGravity,inheritedUnrelated:roofActions.receipts.unrelated}
}
export const collectorSourceIdentity=source=>digest(source)
export function validateCollectorNative(native){
 const {identity,...body}=native
 must(digest(body)===identity,'Stale nested native stock identity')
 return native
}
export function rebindCollectorNative(source,native){
 validateCollectorNative(native)
 must(native.geometry.firstFfl===source.ownerFirstFfl&&native.geometry.groundClear===source.native.geometry.groundClear,'Owner levels changed; explicit HAD/MAT reentry required')
 // Preserve inherited evidence pin, derive affected live levels and roof from actual source.
 const roofGeometry=native.geometry.roof,delta=native.geometry.firstFfl-source.had.firstFfl
 return {...source,native,ownerFirstFfl:native.geometry.firstFfl,roof:{...source.roof,pitchDeg:roofGeometry.pitch,overhang:roofGeometry.overhang,ridgeInset:roofGeometry.ridgeInset,buildDepth:roofGeometry.totalVertical,eaves:roofGeometry.eavesDatum+delta}}
}
/** Actual radial voussoir wedge, not the whole circle at spring. */
export function archGeometry(a,ffl){
 const rise=a.head-a.spring,half=a.width/2,r=(half*half+rise*rise)/(2*rise),ro=r+a.radialRingTrial
 must(rise>0&&rise<=half&&ro>r,'Unknown/nonsegmental native arch')
 const extent=half*ro/r
 return {id:a.id,wall:a.wall,centre:a.centre,r,ro,extX:[a.centre-extent,a.centre+extent],centreZ:ffl+a.head-r,headZ:ffl+a.head+a.radialRingTrial}
}
const archHighest=(g,x)=>{
 const left=Math.max(g.extX[0],x[0]),right=Math.min(g.extX[1],x[1]); if(left>right)return null
 const d=Math.max(left-g.centre,g.centre-right,0)
 return g.centreZ+Math.sqrt(Math.max(0,g.ro*g.ro-d*d))
}
const roofUnder=(r,x,y)=>{const d=Math.min(x,y,r.shell-x,r.shell-y);return r.eaves+Math.min(d,r.courtInset-d)*Math.tan(r.pitchDeg*Math.PI/180)-r.buildDepth}
const minRoof=(r,b,d)=>Math.min(...[b[0]-d,b[3]+d].flatMap(x=>[b[1]-d,b[4]+d].map(y=>roofUnder(r,x,y))))
const solidArea=(w,h,t)=>w*h-(w-2*t)*(h-2*t)
const boxKgPerMm3=7850e-9
function floorStock(source,b,d,coformed=null){
 const all=[...source.native.stock.units.map(u=>({...u,kind:'plank'})),...source.native.stock.closures]
 const z=source.native.stock.zMm, hits=b[2]-50<z[1]&&b[5]+50>z[0] // G120 combined camber/setting Z50.
 const rows=hits?all.map(u=>({id:u.id,kind:u.kind,marginMm:sep(expand(plan(b),u.id===coformed?.id?coformed.setting:d),u.rect)})).sort((a,b)=>a.marginMm-b.marginMm):[]
 return {minMarginMm:rows[0]?.marginMm??null,closest:rows.slice(0,4),clashes:rows.filter(u=>u.marginMm<=0),clear:rows.every(u=>u.marginMm>0)}
}
function upperClearance(source,b,d){
 const checks=[]
 for(const name of ['court','garden']){
  const y=source.wallCoreFaces[name]
  if(b[1]-d>y[1]||b[4]+d<y[0])continue
  for(const a of source.native.geometry.arches.filter(a=>a.wall===(name==='court'?'court-north':'outer-north'))){
   const g=archGeometry(a,source.ownerFirstFfl),z=archHighest(g,[b[0]-d,b[3]+d])
   if(z!==null)checks.push({id:a.id,outerRingMaxZMm:z,marginMm:b[2]-d-z})
  }
 }
 const roof=minRoof(source.roof,b,d)-b[5]-d, ceiling=b[2]-d-source.ceiling.topZ
 return {roofMarginMm:roof,ceilingMarginMm:ceiling,archChecks:checks,archClear:checks.every(c=>c.marginMm>0),clear:roof>0&&ceiling>0&&checks.every(c=>c.marginMm>0)}
}
function roofItems(source,choice,masts){
 const r=source.rail,d=choice.settingMm,yc=masts.find(m=>m.id==='portal-court/west').atXY[1],yg=masts.find(m=>m.id==='portal-garden/west').atXY[1]
 const topZ=r.centreZ+choice.roof.raiseRailMm+r.depth/2,bottomZ=topZ-r.depth, halfY=choice.roof.headerHalfWidthYMm
 const lowerZ=choice.roof.lowerBottomZMm,lowerTop=lowerZ+choice.roof.lowerDepthMm,off=choice.roof.lowerEndInsetMm
 const lowerX=choice.roof.lowerWidthMm, webT=choice.roof.webThicknessMm
 const members=[]
 for(const m of masts){
  const west=m.id.endsWith('/west'),axes=r.centresX.slice(west?0:2,west?2:4),y=m.atXY[1],x=m.atXY[0]
  const [xp,xq]=west?[x-choice.roof.headerOuterReachMm,Math.max(...axes)+r.width/2+choice.roof.headerEndToeMm]:[Math.min(...axes)-r.width/2-choice.roof.headerEndToeMm,x+choice.roof.headerOuterReachMm]
  const b=box([xp,xq],[y-halfY,y+halfY],[bottomZ,topZ]); members.push({id:m.id+'/header',kind:'header',box:b,areaMm2:solidArea(halfY*2,r.depth,choice.roof.headerWallMm),lengthMm:xq-xp,connection:'closed transverse header, rail end face terminates at its inner Y face; positive shop end weld; real internal diaphragm resistance remains held'})
 }
 r.centresX.forEach((x,i)=>{
  const y=[yc+halfY,yg-halfY], lowerY=[yc+off,yg-off]
  must(lowerY[0]>y[0]&&lowerY[1]<y[1]&&lowerTop<bottomZ,'Missing inboard end reserve or vertical chord separation')
  members.push({id:'rail-'+(i+1)+'/raised',kind:'retained-raised-rail',box:box([x-r.width/2,x+r.width/2],y,[bottomZ,topZ]),areaMm2:r.grossArea,lengthMm:y[1]-y[0],connection:'positive shop weld to transverse header end face; moved existing steel, do not double-count its mass'})
  members.push({id:'rail-'+(i+1)+'/lower',kind:'lower-chord',box:box([x-lowerX/2,x+lowerX/2],lowerY,[lowerZ,lowerTop]),areaMm2:solidArea(lowerX,choice.roof.lowerDepthMm,choice.roof.lowerWallMm),lengthMm:lowerY[1]-lowerY[0],connection:'ends stop within clear roof sector; not in arch territory'})
  members.push({id:'rail-'+(i+1)+'/web',kind:'longitudinal-web',box:box([x-webT/2,x+webT/2],lowerY,[lowerTop,bottomZ]),areaMm2:webT*(bottomZ-lowerTop),lengthMm:lowerY[1]-lowerY[0],connection:'continuous web welded to both longitudinal chord faces; short upper-RHS end remains explicit bending/shear duty'})
  ;[lowerY[0],lowerY[1]-webT].forEach((e,k)=>members.push({id:'rail-'+(i+1)+'/end-'+(k+1),kind:'end-diaphragm',box:box([x-lowerX/2,x+lowerX/2],[e,e+webT],[lowerTop,bottomZ]),areaMm2:lowerX*(bottomZ-lowerTop),lengthMm:webT,connection:'positive closure plate connects both chords and web; subtract coincident web steel in accounting'}))
 })
 const headerSeats=masts.map(m=>{
  const header=members.find(r=>r.id===m.id+'/header'),s=containment(plan(header.box),expand(plan(m.mast),choice.shopRelativeMm+choice.weldToeMm))
  return {id:m.id,header:header.id,mastFootprintSupportedAfterWeldShopMm:s,railSideFaceToeAfterShopMm:choice.roof.headerEndToeMm-choice.weldToeMm-choice.shopRelativeMm,headerEndFaceZMm:[bottomZ,topZ],flushPreparedGrooveTopBottom:true,resistanceAccepted:false}
 })
 return {headerSeats,members:members.map(m=>({...m,checks:upperClearance(source,m.box,d),motionChecks:upperClearance(source,m.box,d+choice.movementScreenMm),addedKg:m.kind==='retained-raised-rail'?0:(m.areaMm2*m.lengthMm-(m.kind==='end-diaphragm'?webT*webT*(bottomZ-lowerTop):0))*boxKgPerMm3})),topCentreZMm:centre(bottomZ,topZ),lowerCentreZMm:centre(lowerZ,lowerTop),railSpanMm:yg-yc-halfY*2,lowerSpanMm:yg-yc-off*2,upperEndCantileverMm:off-halfY,bottomZ,topZ}
}
function mastSeats(source,choice,headBottom){
 const d=choice.settingMm,shop=choice.shopRelativeMm,toe=choice.weldToeMm,baseTop=choice.seatTopZMm
 return source.native.geometry.seats.map(s=>{
  const west=s.id.endsWith('/west'),eastGarden=s.id==='portal-garden/east',joined=s.id==='portal-court/east',sgn=west?1:-1,x0=s.steelContact[west?0:2],y=s.axis[1]
  const inset=eastGarden?choice.gardenEastMastInsetMm:s.id==='portal-court/west'?choice.courtWestMastInsetMm:choice.mastInsetMm,out=eastGarden?choice.gardenEastPlateInsetMm:choice.plateOutboardInsetMm
  const x=x0+sgn*inset,w=choice.mastWidthXMm,h=choice.mastWidthYMm,wx=[x-w/2,x+w/2],wy=[y-h/2,y+h/2]
  const steelTop=source.native.geometry.steelZ[1],base=joined?source.joined.seats.find(e=>e.id==='west').box:box(range(x0+sgn*out,x0+sgn*choice.plateInboardEndMm),[y-choice.plateHalfWidthYMm,y+choice.plateHalfWidthYMm],[steelTop,baseTop])
  const mast=box(wx,wy,[baseTop,headBottom]),supportPlate=plan(base),wallKey=s.id.includes('court')?'court':'garden',wallY=source.wallCoreFaces[wallKey]
  const arches=source.native.geometry.arches.filter(a=>a.wall===(wallKey==='court'?'court-north':'outer-north')).map(a=>archGeometry(a,source.ownerFirstFfl))
  const archMargins=arches.map(a=>({id:a.id,marginMm:Math.max(a.extX[0]-(wx[1]+d),(wx[0]-d)-a.extX[1])})),minArch=Math.min(...archMargins.map(a=>a.marginMm))
  const floor=floorStock(source,base,d+toe),coForm=joined?floorStock(source,base,d+toe,{id:'closure-87',setting:choice.joinedClosureRelativeMm+toe}):null
  const padMargin=containment(s.padRect,expand(supportPlate,d)),flangeMargin=containment(s.steelContact,expand(supportPlate,shop+toe))
  const mastSeatMargin=containment(supportPlate,expand(plan(mast),shop+toe)),coreMargin=Math.min(wy[0]-d-wallY[0],wallY[1]-wy[1]-d)
  const joinedMain=joined?containment(plan(source.joined.main.box),expand(plan(mast),shop+toe)):null
  const mastKg=solidArea(w,h,choice.mastWallMm)*(headBottom-baseTop)*boxKgPerMm3,baseKg=joined?0:vol(base)*boxKgPerMm3
  const openLength=headBottom-baseTop,t=choice.mastWallMm,Iweak=(h*w**3-(h-2*t)*(w-2*t)**3)/12
  const idealPinnedGrossEulerKn=Math.PI**2*200000*Iweak/openLength**2/1000
  const Ix=(w*h**3-(w-2*t)*(h-2*t)**3)/12
  const sectionScreen={areaMm2:solidArea(w,h,t),IxMm4:Ix,ZxMm3:Ix/(h/2),wallThicknessMm:t,medianEnclosedAreaMm2:(w-t)*(h-t),solidAreaMm2:w*h,solidZxMm3:w*h*h/6,solidAdditionalKg:(w-2*t)*(h-2*t)*openLength*boxKgPerMm3,idealSolidPinnedGrossEulerKn:Math.PI**2*200000*(h*w**3/12)/openLength**2/1000}
  // Two transverse web stiffener plates, coped both root zones, one at each end of the mast footprint. Root cut-outs not credited as steel.
  const p=source.portalSection,clearWeb=p.depthMm-2*(p.flangeThicknessMm+p.rootRadiusMm)
  const clip=p.rootRadiusMm+shop+toe,innerZ0=source.native.geometry.steelZ[0]+p.flangeThicknessMm,innerZ1=steelTop-p.flangeThicknessMm,webY=p.webThicknessMm/2,edgeY=p.widthMm/2-(shop+toe+5),tPlate=10
  // 45-degree copes conservatively remove the full root-radius triangle plus weld/setting stock. Four profiled plates at two distinct X planes.
  const polygonFor=side=>[[webY,innerZ0+clip],[webY+clip,innerZ0],[edgeY,innerZ0],[edgeY,innerZ1],[webY+clip,innerZ1],[webY,innerZ1-clip]].map(([a,z])=>[y+side*a,z])
  // The CE G119 12 mm cheeks and tool apertures occupy the aligned mast-edge planes. Move stiffeners to two inboard full-web stations, never cut those qualified geometric parts.
  const cheekStart=joined?Math.min(...source.mechanical.cheekBoxes.map(b=>b[0])):null
  const stiffenerXs=joined?[cheekStart-40,cheekStart-15]:wx
  const panels=stiffenerXs.flatMap(px=>[-1,1].map(side=>({xMm:[px-tPlate/2,px+tPlate/2],yzPolygon:polygonFor(side)})))
  const stiffnessKg=4*tPlate*((edgeY-webY)*(innerZ1-innerZ0)-clip*clip)*boxKgPerMm3
  const cheekReserve=joined?cheekStart-(Math.max(...stiffenerXs)+tPlate/2+shop+toe):null
  const stiffnessXReserve=Math.min(...stiffenerXs.map(px=>Math.min(px-s.steelContact[0],s.steelContact[2]-px)-tPlate/2-shop-toe))
  const stiffener={trialThicknessMm:tPlate,panels,existingCheekReserveMm:cheekReserve,stiffenerInSeatStockMm:stiffnessXReserve,mastToStiffenerXOffsetsMm:stiffenerXs.map(px=>x-px),maxLocalLongitudinalLoadSpreadMm:Math.max(...stiffenerXs.map(px=>Math.abs(x-px))),existingToolPathPreserved:joined?cheekReserve>0:null,clearStraightWebMm:clearWeb,copeLegMm:clip,outerToeReserveMm:5,webWeldLengthMm:innerZ1-innerZ0-2*clip,eachFlangeWeldLengthMm:edgeY-webY-clip,addedKg:stiffnessKg,rootCopeRadiusMm:p.rootRadiusMm,positiveWeldToTopBottomAndWebRequired:true,finiteRootProfileAndFabricationHeld:true}
  const conditionalLocalGeometry=padMargin>0&&flangeMargin>0&&mastSeatMargin>0&&coreMargin>0&&minArch>0&&stiffnessXReserve>0&&(!joined||joinedMain>0&&cheekReserve>0)&&(floor.clear||joined&&coForm.clear)
  return {id:s.id,atXY:[x,y],base,mast,retainedJoinedBase:joined,seatChecks:{padFullFootprintAfterIndependentMm:padMargin,flangeAndWeldShopMarginMm:flangeMargin,mastToeToSeatAfterShopMm:mastSeatMargin,wallCoreAfterIndependentMm:coreMargin,archMargins,minArchMm:minArch,archAfterSeparateMotionMm:minArch-choice.movementScreenMm,coreAfterSeparateMotionMm:coreMargin-choice.movementScreenMm,joinedMainToeMarginMm:joinedMain,floor,coForm,independentFloorStockClear:floor.clear,conditionalLocalGeometry},stiffener,sectionScreen,mastKg,baseKg,openLengthMm:openLength,IweakMm4:Iweak,idealPinnedGrossEulerKn,grossCompressionResistanceAccepted:false,assembly:'fabricate complete solid end block / seated UC module with internal stiffeners; CE retain joined step and main; erect steel mast before masonry with positive welded ends; no plank cuts or reliance on mortar tension; specialist bolted erection substitute and full lateral support unqualified'}
 })
}
function actions(source,roof,masts){
 if(source.native.identity!==read('court-east-positive-native-source.json').identity||digest(source.roof)!==digest(read('court-east-roof-normal-actions-source.json').roof)||digest(source.roofActions)!==digest(read('court-east-roof-normal-actions-replay.json')))return {held:true,reason:'Changed native stock withdraws old simultaneous G120 controls until recompiled; no stale load reuse'}
 const api=readReverseActionsSource(),rows=[],added=[]
 for(const m of masts){added.push({id:m.id+'/mast',kg:m.mastKg,at:centre3(m.mast),portal:m.id.split('/')[0]},{id:m.id+'/stiffener',kg:m.stiffener.addedKg,at:[...m.atXY,centre(...source.native.geometry.steelZ)],portal:m.id.split('/')[0]});if(m.baseKg)added.push({id:m.id+'/base',kg:m.baseKg,at:centre3(m.base),portal:m.id.split('/')[0]})}
 // Separate explicit steel additions; retain existing rails rather than count their mass twice. Assign half a symmetric new web/chord to each actual head strip.
 for(const r of roof.members){if(!r.addedKg)continue;const at=centre3(r.box);if(r.kind==='header')added.push({id:r.id,kg:r.addedKg,at,portal:r.id.split('/')[0]});else for(const portal of ['portal-court','portal-garden'])added.push({id:r.id+'/'+portal,kg:r.addedKg/2,at:[at[0],source.roofActions.comparisons[0].rollTransfer.trials.find(t=>t.role==='strict-interior').control.actions.find(a=>a.id===portal).atXYZMm[1],at[2]],portal})}
 for(const c of source.roofActions.comparisons){
  const old=c.rollTransfer.trials.find(t=>t.role==='strict-interior'),control=structuredClone(old.control)
  const court=control.actions.find(a=>a.id==='portal-court'),garden=control.actions.find(a=>a.id==='portal-garden'),h=court.forceKn[1],z0=court.atXYZMm[2],z=roof.topCentreZMm
  // Internal transfer of opposite horizontal actions at SAME roof datum; translate once to floor plane.
  const shearRoll=h*(z-z0)/1000,freeRoll=old.transferredRollCoupleKnm-shearRoll,pitch=(z-roof.lowerCentreZMm)/1000
  // Source residual is about the WEST native pad reaction axis, not the independent X7300 probe.
  const mz=old.unqualifiedLocalPortalWrenches.find(a=>a.id==='portal-court').unresolved[5],xStation=source.native.geometry.seats.find(q=>q.id==='portal-court/west').axis[0],xs=source.rail.centresX
  const mean=xs.reduce((n,x)=>n+x,0)/xs.length,denom=xs.reduce((n,x)=>n+(x-mean)**2,0),f=-h,m=-mz-(mean-xStation)/1000*f
  const chords=xs.map(x=>{const H=f/4+m*(x-mean)*1000/denom,lo=freeRoll/(4*pitch),hi=H-lo;return {xMm:x,upperCourtKn:hi,lowerCourtKn:lo,gardenUpperKn:-hi,gardenLowerKn:-lo}})
  const resultants={Fy:chords.reduce((n,q)=>n+q.upperCourtKn+q.lowerCourtKn,0),Mz:chords.reduce((n,q)=>n+(q.xMm-xStation)/1000*(q.upperCourtKn+q.lowerCourtKn),0),MxAboutRoofTop:chords.reduce((n,q)=>n+q.lowerCourtKn*pitch,0)}
  const residuals={Fy:smooth(resultants.Fy+h),Mz:smooth(resultants.Mz+mz),MxAboutFloor:smooth(resultants.MxAboutRoofTop+shearRoll-old.transferredRollCoupleKnm)}
  must(Object.values(residuals).every(v=>Math.abs(v)<1e-8),'Unbalanced collector action transfer')
  const individualHeaderDuties=masts.map(m=>{
   const west=m.id.endsWith('/west'),courtSide=m.id.includes('court'),q=chords.slice(west?0:2,west?2:4),s=courtSide?1:-1,[mx]=m.atXY
   const top=m.mast[5],bottom=m.mast[2],Fy=s*q.reduce((n,a)=>n+a.upperCourtKn+a.lowerCourtKn,0),Mz=s*q.reduce((n,a)=>n+(a.xMm-mx)/1000*(a.upperCourtKn+a.lowerCourtKn),0)
   const momentAt=datum=>-s*q.reduce((n,a)=>n+(z-datum)/1000*a.upperCourtKn+(roof.lowerCentreZMm-datum)/1000*a.lowerCourtKn,0)
   const Mx=momentAt(bottom),v=m.sectionScreen,bending=Math.abs(Mx)*1e6/v.ZxMm3,tor= Math.abs(Mz)*1e6/(2*v.medianEnclosedAreaMm2*v.wallThicknessMm)
   const comparativeElasticScreen={MxGrossElasticBendingMPa:bending,MzMedianThinWallTorsionalShearApproxMPa:tor,idealBendingPlusApproxTorsionVMMPa:Math.sqrt(bending*bending+3*tor*tor),sameEnvelopeSolidMxBendingMPa:Math.abs(Mx)*1e6/v.solidZxMm3,actualCombinedSectionActionAvailable:false,steelGradeAndResistanceAccepted:false,scope:'Vertical mast Z axis: Mz is torsion NOT weak-axis bending. Rectangular gross and median closed-cell torsion are illustrative, not actual peak stress; excludes other actions, stress concentrations, deflection, buckling, root/corner and weld effects.'}
   return {id:m.id,comparativeElasticScreen,collectorOnlyFyKn:Fy,collectorOnlyMzKnm:Mz,collectorOnlyMxAtHeaderKnm:momentAt(top),collectorOnlyMxAtMastBaseKnm:momentAt(bottom),eachLowerChordEndCoupleKnm:q.map(a=>s*a.lowerCourtKn*pitch),shortUpperRailEndMm:roof.upperEndCantileverMm,actualNetMastWrenchAvailable:false}
  })
  for(const p of [court,garden])for(const a of added.filter(a=>a.portal===p.id)){const n=a.kg*9.81/1000;p.forceKn[2]-=n;p.momentKnm[0]-=n*(a.at[1]-p.atXYZMm[1])/1000;p.momentKnm[1]+=n*(a.at[0]-p.atXYZMm[0])/1000}
  const ret=compareReverseActions(api,control)
  // Same envelope solid rectangle seeks a finite improvement without claiming a steel grade or masonry restraint. Reapply only its added G to these same signed controls.
  const solidControl=structuredClone(control)
  for(const m of masts){const p=solidControl.actions.find(q=>q.id===m.id.split('/')[0]),at=centre3(m.mast),G=m.sectionScreen.solidAdditionalKg*9.81/1000;p.forceKn[2]-=G;p.momentKnm[0]-=G*(at[1]-p.atXYZMm[1])/1000;p.momentKnm[1]+=G*(at[0]-p.atXYZMm[0])/1000}
  const solidRet=compareReverseActions(api,solidControl)
  const sameEnvelopeSolidTrial={additionalKg:masts.reduce((n,m)=>n+m.sectionScreen.solidAdditionalKg,0),additionalGravityKn:masts.reduce((n,m)=>n+m.sectionScreen.solidAdditionalKg*9.81/1000,0),allFourNativeSeatForces:solidRet.portal.flatMap(p=>p.seats.map(q=>({id:q.id,downKn:q.downKn,atXYMm:q.atXYMm}))),actualUnresolvedWrenchKnKnm:solidRet.beforeUnqualifiedPlaceholders.actualUnresolvedWrenchKnKnm,lowerStockContained:solidRet.lowerStockContained,sectionAndRestraintQualified:false,scope:'Same envelope solid trial changes G only; new torsion/local weld/section resistance, fixity, movement and positive lower reaction path must be checked before selecting it. No strength assumption; no automatic adoption.'}
  rows.push({id:c.id,control,oldC_Knm:old.transferredRollCoupleKnm,roofHorizontalPairRollKnm:shearRoll,freeRollAtRaisedRailKnm:freeRoll,chordPitchMm:pitch*1000,chords,residuals,individualHeaderDuties,sameEnvelopeSolidTrial,addedSteelKn:added.reduce((n,a)=>n+a.kg*9.81/1000,0),postAddedWeight:{allFourNativeSeatMargins:ret.portal.flatMap(p=>p.seats.map(a=>{
   const r=source.native.geometry.seats.find(q=>q.id===a.id).steelContact
   return {id:a.id,downKn:a.downKn,atXYMm:a.atXYMm,marginMm:containment(r,[...a.atXYMm,...a.atXYMm]),geometricFiniteContactPossible:a.downKn>0&&containment(r,[...a.atXYMm,...a.atXYMm])>0,resistanceAccepted:false}
  })),normalContactComparison:ret.normalContactComparison,lowerStockContained:ret.lowerStockContained,portals:ret.portal.map(p=>({id:p.id,negativeSeatIds:p.negativeSeatIds,unresolvedWrenchBeforePlaceholderKnKnm:p.unresolvedWrenchBeforePlaceholderKnKnm,seats:p.seats})),actualUnresolvedWrenchKnKnm:ret.beforeUnqualifiedPlaceholders.actualUnresolvedWrenchKnKnm},memberResistanceAccepted:false})
 }
 return {held:false,addedStock:added,cases:rows,actualDemandAvailable:false,physicalClosureAccepted:false}
}
export function compareCollector(source,choice,previous){
 validateCollectorNative(source.native)
 must(source.ownerFirstFfl===source.native.geometry.firstFfl&&source.ownerFirstFfl===3800&&source.native.geometry.groundClear===3100&&source.ceiling.finishZ===source.ownerFirstFfl+2750&&source.ceiling.topZ===source.had.roofDevelopment.protectedCeiling.top&&source.ceiling.topZ===6620,'Owner levels or ceiling changed; explicit HAD/MAT reentry required')
 must(choice.schema==='str-court-east-collector-choice/1'&&choice.sourceIdentity===collectorSourceIdentity(source),'Stale collector geometry/source choice')
 for(const q of Object.values(choice).filter(x=>typeof x==='number'))must(finite(q)&&q>=0,'Nonfinite/negative collector geometry')
 must(choice.settingMm>=20&&choice.shopRelativeMm>=1&&choice.weldToeMm>=4&&choice.joinedClosureRelativeMm>=5&&choice.movementScreenMm>=3,'Weakened setting or weld envelope')
 must(choice.plateInboardEndMm>Math.max(choice.plateOutboardInsetMm,choice.gardenEastPlateInsetMm)&&choice.plateHalfWidthYMm>0&&choice.seatTopZMm===source.joined.main.box[5]&&choice.seatTopZMm>source.native.geometry.steelZ[1]&&choice.seatTopZMm<source.native.geometry.firstFfl,'Malformed or discontinuous supported end block')
 must(choice.mastWallMm>0&&2*choice.mastWallMm<Math.min(choice.mastWidthXMm,choice.mastWidthYMm),'Invalid finite closed mast section')
 must(finite(choice.roof.raiseRailMm)&&choice.roof.raiseRailMm>=0&&Object.entries(choice.roof).filter(([k])=>k!=='raiseRailMm').every(([,x])=>finite(x)&&x>0),'Invalid roof framing trial')
 const q=choice.roof,rail=source.rail
 must(2*q.lowerWallMm<Math.min(q.lowerWidthMm,q.lowerDepthMm)&&2*q.headerWallMm<Math.min(2*q.headerHalfWidthYMm,rail.depth),'Invalid closed roof chord or header section')
 must(q.webThicknessMm+2*(choice.shopRelativeMm+choice.weldToeMm)<Math.min(q.lowerWidthMm,rail.width),'Web does not fit both positive chord faces')
 must(q.webThicknessMm<q.lowerEndInsetMm-q.headerHalfWidthYMm,'End diaphragm stock exceeds the inboard neck')
 const headBottom=source.rail.centreZ+choice.roof.raiseRailMm-source.rail.depth/2,masts=mastSeats(source,choice,headBottom),roof=roofItems(source,choice,masts)
 const matPlaneY=source.roof.shell-source.mat.qZ[0][0],matZ=source.mat.qZ.slice(0,2).map(q=>q[1]).sort((a,b)=>a-b)
 const matCrossings=roof.members.filter(m=>m.box[1]<matPlaneY&&m.box[4]>matPlaneY&&m.box[2]<matZ[1]&&m.box[5]>matZ[0]).map(m=>({id:m.id,yMm:matPlaneY,xzMm:[m.box[0],Math.max(m.box[2],matZ[0]),m.box[3],Math.min(m.box[5],matZ[1])]}))
 // Return walls are not a free void: retain local formed head pocket requirements.
 const headPockets=roof.members.filter(m=>m.kind==='header').flatMap(m=>source.had.wallStock.filter(w=>w.a[0]===w.b[0]).flatMap(w=>{
  const r=[w.core[0],Math.min(w.a[1],w.b[1]),w.core[1],Math.max(w.a[1],w.b[1])],p=plan(m.box)
  return sep(expand(p,choice.settingMm),r)<=0?[{member:m.id,wall:w.id,expandedHeadReservation:expand(p,choice.settingMm),zMm:[m.box[2]-choice.settingMm,m.box[5]+choice.settingMm]}]:[]
 }))
 const roofClear=roof.members.every(m=>m.checks.clear)&&roof.headerSeats.every(h=>h.mastFootprintSupportedAfterWeldShopMm>0&&h.railSideFaceToeAfterShopMm>0),motionClear=roof.members.every(m=>m.motionChecks.clear)&&masts.every(m=>m.seatChecks.archAfterSeparateMotionMm>0&&m.seatChecks.coreAfterSeparateMotionMm>0),localConditional=masts.every(m=>m.seatChecks.conditionalLocalGeometry),allIndependent=masts.every(m=>m.seatChecks.independentFloorStockClear)
 must(roof.members.every(m=>finite(m.addedKg)&&m.addedKg>=0&&m.lengthMm>0&&m.areaMm2>0)&&masts.every(m=>m.openLengthMm>0&&finite(m.mastKg)&&m.mastKg>0&&finite(m.baseKg)&&m.baseKg>=0),'Nonpositive finite added stock')
 const archHeadReentry=source.native.geometry.arches.filter(a=>source.ownerFirstFfl+a.head>source.ceiling.finishZ).map(a=>({id:a.id,openingHeadZ:source.ownerFirstFfl+a.head,ringCrownZ:source.ownerFirstFfl+a.head+a.radialRingTrial,headAboveFlatMm:source.ownerFirstFfl+a.head-source.ceiling.finishZ,acceptance:false}))
 const results=actions(source,roof,masts)
 const receipts={plateStock:digest([source.native.stock,masts.map(m=>[m.base,m.seatChecks.floor,m.seatChecks.coForm])]),archAndRoof:digest([source.native.geometry.arches,source.roof,source.ceiling,roof]),mastSeat:digest([source.native.geometry.seats,source.joined,masts]),materialReentry:digest([source.mat,source.had,matCrossings,headPockets,archHeadReentry]),simultaneous:digest(results),inheritedGravity:source.native.identity===read('court-east-positive-native-source.json').identity?source.inheritedGravity:null,inheritedUnrelated:source.inheritedUnrelated}
 return {schema:'str-court-east-collector-replay/1',sourceIdentity:choice.sourceIdentity,choice,masts,roof,checks:{allIndependentFloorStockClear:allIndependent,localConditional,roofClear,motionClear,geometryPassed:allIndependent&&localConditional&&roofClear&&motionClear,conditionalPositiveSteelGeometry:localConditional&&roofClear&&motionClear,matCrossings,headPockets,archHeadReentry,materialReentryAccepted:false,actualCeilingDrop:false},actions:results,receipts,previousEvidence:previous?Object.entries(previous).map(([stage,value])=>({stage,state:digest(receipts[stage])===digest(value)?'retained':'withdrawn'})):[],holds:['roof rails moved upward: actual purlin/heel/hip weld and weather/vent independence require ROF/MAT reentry','upper return head pockets and retained court-east closure-87 measured co-form require architectural and grout/shear evidence; no active source changes','closed mast ideal Euler and severe gross bending/torsion screen only; actual section strength, lateral guide/fixity, serviceability, weld/stiffener, corrosion/fire and action combinations held; solid same-envelope is a separate weight-sensitive comparison, not adoption','owner ceiling is native FFL plus 2750; represented FIRST arch opening heads above that plane require HAD ceiling/opening reentry; no ceiling drop credited','positive header/end face welds and finite support stock do not qualify bearing, weld, base/web, lower tie/cage or foundation resistance','added dead stock is a transparent simultaneous comparison, not accepted global G/Q/pressure distribution','lower-grid signed residual remains a physical duty; no placeholder credit'],actualDemandAvailable:false,physicalAcceptance:false,constructionReadiness:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const s=readCollectorSource(),c=read('court-east-collector-inputs.json');if(process.argv.includes('--identity'))process.stdout.write(collectorSourceIdentity(s)+'\n');else{const b=JSON.stringify(compareCollector(s,c),null,2)+'\n',p=new URL('court-east-collector-replay.json',here);if(process.argv.includes('--write'))writeFileSync(p,b);else if(process.argv.includes('--check')){must(readFileSync(p,'utf8')===b,'Stale collector replay')}else process.stdout.write(b)}
}
