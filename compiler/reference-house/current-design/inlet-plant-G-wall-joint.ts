/** Source-bound conditional component; never an adopted carrier receiver. */
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {sha256SemanticFingerprint} from '../../core/identity.js'
import {inletCabinetProductFacts} from './inlet-cabinet-copper.js'
import {exactSegmentBoxDistance} from '../../../project/had/studies/incoming-water-geometry.mjs'
import {admitGWallJointChoice} from './inlet-plant-G-wall-joint-choice.js'

export const GWallJointReferences={
 checkedOn:'2026-12-02',bolt:'M16 coarse A4-70 reference',boltDiameterMm:16,boltStressAreaMm2:157,boltProofReferenceMpa:450,
 proofSource:'https://bssa.org.uk/bssa_articles/stainless-steel-fasteners-2/',
 areaSource:'https://www.bossard.com/-/media/bossard-group/website/documents/technical-resources/en/f-004-en.pdf',
 authoredFlexureDiameterMm:13,rootScope:'Authored13mm flexure comparison with separate M16 stress area157mm2; not a physical thread-root/notch model or guaranteed bound on actual fastener stress.',
 plateAndCollar:'316L reference',plateDensityKgM3:8030,plateProofReferenceMpa:170,
 plateSource:'https://www.atimaterials.com/Products/Pages/ati-316l.aspx',
 qualification:'Material-property references only; no actual supply/certificate, thread/weld/plate, masonry or design resistance is accepted.'
} as const
const root=new URL('../../../',import.meta.url)
const boxGap=(a:number[],b:number[])=>Math.hypot(...[0,1,2].map(k=>Math.max(a[k]!-b[k]!-b[k+3]!,b[k]!-a[k]!-a[k+3]!,0)))
/** Inspection projections from the same source geometry, not fabrication cuts. */
export function drawGWallJoint(request:any,result:any,geometry:any){
 const G=geometry.collar.pointMm,[gx,,gz]=G,q=request.choice.wallJoint,t=request.choice.dimensionsMm.plateThickness,size=request.choice.dimensionsMm.wallPlate,[south,north]=geometry.coreMm
 const px=(x:number)=>250+.8*(x-gx),py=(y:number)=>70+.8*(y-3340),ex=(x:number)=>740+1.4*(x-gx),ez=(z:number)=>220-1.4*(z-gz)
 const rect=(x:number,y:number,w:number,h:number,style:string)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" style="${style}"/>`
 const plan=(box:number[],style:string)=>rect(px(box[0]!),py(box[1]!),.8*box[3]!, .8*box[4]!,style)
 const line=(a:number[],b:number[],width:number,color:string)=>`<line x1="${px(a[0]!)}" y1="${py(a[1]!)}" x2="${px(b[0]!)}" y2="${py(b[1]!)}" stroke="${color}" stroke-width="${.8*width}"/>`
 const group=result.geometry.find((g:any)=>g.id==='high-wall-rail'),parts:string[]=[]
 parts.push(plan([gx-125,geometry.finishedFacesMm[0],gz,250,geometry.finishedFacesMm[1]-geometry.finishedFacesMm[0],1],'fill:#eee;stroke:#aaa'))
 parts.push(plan([gx-125,south,gz,250,north-south,1],'fill:#d4c4b0;stroke:#6a5541'))
 for(const plate of group.plates.filter((p:any)=>p.node==='wallG'))parts.push(plan(plate.boxMm,'fill:#777;stroke:#333'))
 for(const b of geometry.bolts){
  parts.push(line([b.xMm,geometry.rearHeadBearingYMm],[b.xMm,geometry.frontThreadPlaneYMm],16,'#777'))
  parts.push(line(b.headEndMm,b.withdrawalEndMm,2*q.socketRadiusMm,'#3c83ab55'))
  for(const body of b.stock)if(body.boxMm)parts.push(plan(body.boxMm,'fill:#d9a64e88;stroke:#9e6419'))
 }
 for(const m of group.members.filter((m:any)=>Math.min(m.pa[2],m.pb[2])-m.size/2<=gz&&Math.max(m.pa[2],m.pb[2])+m.size/2>=gz)){
  if(m.pa[0]===m.pb[0]&&m.pa[1]===m.pb[1])parts.push(plan([m.pa[0]-m.size/2,m.pa[1]-m.size/2,gz,m.size,m.size,1],'fill:#444'))
  else parts.push(line(m.pa,m.pb,m.size,'#444'))
 }
 for(const c of geometry.collarRemoval)parts.push(plan(c.sweptBoxMm,'fill:#9864ab22;stroke:#9864ab;stroke-dasharray:4 3'))
 parts.push(`<circle cx="${px(G[0])}" cy="${py(G[1])}" r="${.8*geometry.collar.outerRadiusMm}" fill="#c49e56" stroke="#543"/><circle cx="${px(G[0])}" cy="${py(G[1])}" r="${.8*geometry.collar.boreRadiusMm}" fill="white" stroke="#543"/>`)
 const outlet=request.reference.paths.find((p:any)=>p.id==='plant/outlet-stem')
 if(!outlet||!Number.isFinite(outlet.radiusMm)||outlet.radiusMm<=0)throw Error('G_JOINT/actual-outlet-body-required')
 const jacket=outlet.radiusMm
 parts.push(`<circle cx="${px(G[0])}" cy="${py(G[1])}" r="${.8*jacket}" fill="none" stroke="#987" stroke-dasharray="5 4"/>`)
 parts.push(rect(ex(gx-size/2),ez(gz+size/2),1.4*size,1.4*size,'fill:#eee;stroke:#333'))
 for(const b of geometry.bolts){parts.push(rect(ex(b.xMm-q.tapBlockWidthMm/2),ez(b.zMm+q.tapBlockWidthMm/2),1.4*q.tapBlockWidthMm,1.4*q.tapBlockWidthMm,'fill:#d9a64e66;stroke:#9e6419'));parts.push(`<circle cx="${ex(b.xMm)}" cy="${ez(b.zMm)}" r="${.7*q.wallBoreMm}" fill="white" stroke="#333"/>`)}
 parts.push(rect(ex(gx-request.choice.sectionsMm.post[0]/2),ez(gz+request.choice.sectionsMm.post[0]/2),1.4*request.choice.sectionsMm.post[0],1.4*request.choice.sectionsMm.post[0],'fill:none;stroke:#555;stroke-dasharray:4 3'))
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="700" viewBox="0 0 1000 700"><rect width="1000" height="700" fill="white"/><g font-family="sans-serif" font-size="14"><text x="30" y="28" font-size="20">G wall component: unadopted conditional comparison</text><text x="30" y="50">Source projections in mm; inspection view only. Geometry is not a shop drawing or capacity approval.</text>${parts.join('')}<text x="30" y="620">Plan at G: rear bolt/socket withdrawal in blue; split collar sweeps in violet; removed jacket band dashed.</text><text x="30" y="642">${q.localJacketOpeningLengthMm} mm jacket band; ${q.boltWithdrawalMm} mm rear withdrawal; ${geometry.collarRemoval[0].minimumKnownBodyReserveMm} mm conservative collar/rail reserve.</text><text x="585" y="370">Utility elevation: ${size} × ${size} × ${t} plate,</text><text x="585" y="393">4 × ${q.wallBoreMm} bores at ±${q.boltPatternEachXMm} X / ±${q.boltPatternEachZMm} Z.</text><text x="585" y="425">Orange: captive/tapped-block envelopes.</text><text x="585" y="448">Dashed centre: existing wall-arm footprint.</text><text x="585" y="490">Actual core ${south}–${north}; lining relief needed.</text><text x="30" y="674" fill="#943">Head/thread/weld/grip, human access/capture, whole-rail removal and receiver capacity remain unqualified.</text></g></svg>`
}
export function deriveGWallJointGeometry(request:any,result:any){
 const q=admitGWallJointChoice(request.choice.wallJoint),wall=request.reference.wall,G=result.supports.find((s:any)=>s.id==='G'),group=result.geometry.find((g:any)=>g.id==='high-wall-rail')
 if(!G||!group||wall.id!=='plant-intermediate-arch'||wall.a[1]!==wall.b[1]||wall.structuralCore.length!==2)throw Error('G_JOINT/actual-wall-guide-required')
 const [gx,gy,gz]=G.pointMm,[south,north]=wall.structuralCore,t=request.choice.dimensionsMm.plateThickness,size=request.choice.dimensionsMm.wallPlate
 const rearHeadBearingYMm=south-t-q.washerThicknessMm,frontThreadPlaneYMm=north+t+q.tapBlockLengthMm/2,headEnd=rearHeadBearingYMm-q.headLengthMm
 const materials={...GWallJointReferences,elasticModulusMpa:request.steelLaw.elasticModulusMpa,poissonRatio:request.steelLaw.poissonRatio,boltDensityKgM3:request.steelLaw.densityKgM3}
 const stock=(id:string,box:number[],receiver:'front'|'rear')=>({id,boxMm:box,pointMm:box.slice(0,3).map((v,k)=>v+box[k+3]!/2),kg:box.slice(3).reduce((n,v)=>n*v,1)*materials.plateDensityKgM3/1e9,receiver})
 const bolts=[-1,1].flatMap(sx=>[-1,1].map(sz=>{
  const x=gx+sx*q.boltPatternEachXMm,z=gz+sz*q.boltPatternEachZMm
  const tubeRadius=materials.boltDiameterMm/2,frontEnd=north+t+q.tapBlockLengthMm,overhang=frontEnd-frontThreadPlaneYMm
  return {id:`G/${sx}/${sz}`,xMm:x,zMm:z,frontTransferPointMm:[x,frontThreadPlaneYMm,z],headEndMm:[x,headEnd,z],withdrawalEndMm:[x,headEnd-q.boltWithdrawalMm,z],
   stock:[stock('front-tap-block',[x-q.tapBlockWidthMm/2,north+t,z-q.tapBlockWidthMm/2,q.tapBlockWidthMm,q.tapBlockLengthMm,q.tapBlockWidthMm],'front'),
    stock('rear-washer',[x-q.washerWidthMm/2,south-t-q.washerThicknessMm,z-q.washerWidthMm/2,q.washerWidthMm,q.washerThicknessMm,q.washerWidthMm],'rear'),
    stock('rear-head-cover',[x-q.headWidthMm/2,headEnd,z-q.headWidthMm/2,q.headWidthMm,q.headLengthMm,q.headWidthMm],'rear'),
    {id:'front-thread-overhang',pointMm:[x,(frontThreadPlaneYMm+frontEnd)/2,z],kg:Math.PI*tubeRadius**2*overhang*materials.boltDensityKgM3/1e9,receiver:'front'}]
  }
 }))
 const pierLimits=[Math.min(wall.a[0],wall.b[0]),Math.max(wall.a[0],wall.b[0])]
 const holes=bolts.map(b=>({id:b.id,wallPierReserveMm:Math.min(b.xMm-pierLimits[0]!,pierLimits[1]!-b.xMm,...wall.holes.map((h:number[])=>b.xMm<h[0]!?h[0]!-b.xMm:b.xMm>h[1]!?b.xMm-h[1]!:0))-q.wallBoreMm/2-2*request.reference.settingsEachMm,
  plateEdgeLigamentMm:Math.min(size/2-Math.abs(b.xMm-gx),size/2-Math.abs(b.zMm-gz))-q.wallBoreMm/2-q.localManufacturingLossMm,
  shaftRadialClearanceMm:(q.wallBoreMm-materials.boltDiameterMm)/2-q.localManufacturingLossMm}))
 const fixed=[...request.reference.obstacles,{id:'actual-valve-body',boxMm:request.reference.referenceValve.bodyMm},{id:'actual-valve-stem',boxMm:request.reference.referenceValve.stemMm}].filter((o:any)=>o.id!=='actual-plant-south-east-pier'&&o.id!=='actual-vessel-home-conservative-box')
 const tools=bolts.map(b=>({id:b.id,minimumKnownBodyReserveMm:Math.min(...fixed.map((o:any)=>exactSegmentBoxDistance(b.headEndMm,b.withdrawalEndMm,o.boxMm)-q.socketRadiusMm-2*request.reference.settingsEachMm)),
  backingPanelApertureReserveMm:size/2-Math.max(Math.abs(b.xMm-gx),Math.abs(b.zMm-gz))-q.socketRadiusMm-q.localManufacturingLossMm,
  withdrawalLengthReserveMm:q.boltWithdrawalMm-(north+t+q.tapBlockLengthMm-headEnd)}))
 const bareMaximum=inletCabinetProductFacts.pipe.maximumOuterDiameterIncludingOvalityMm/2,collarLength=request.choice.dimensionsMm.collarAxialWidth
 const collar={pointMm:[gx,gy,gz],boreRadiusMm:bareMaximum+q.collarRadialFitMm,outerRadiusMm:q.collarOuterRadiusMm,lengthMm:collarLength,
  localBoreReferenceReserveMm:q.collarRadialFitMm,fieldAdjustmentReserveMm:q.fieldAdjustmentEachMm-2*request.reference.settingsEachMm,
  jacketOpeningReserveMm:(q.localJacketOpeningLengthMm-collarLength)/2-2*request.reference.settingsEachMm-q.localManufacturingLossMm-5,
  stockKg:Math.PI*(q.collarOuterRadiusMm**2-(bareMaximum+q.collarRadialFitMm)**2)*collarLength*materials.plateDensityKgM3/1e9,
  withdrawalEndsMm:[[-q.collarHalfWithdrawalMm,0,0],[q.collarHalfWithdrawalMm,0,0]].map(v=>[gx+v[0]!,gy,gz]),
  scope:'Split bare-pipe collar inside an explicitly removed jacket/insulation band. Bored-guide clearance and field-adjustment targets are not measured alignment, grip, wear or thermal closure. Fixed/gripping use is not qualified.'}
 if(collar.outerRadiusMm<=collar.boreRadiusMm)throw Error('G_JOINT/positive-collar-stock-required')
 // An outward X translation sweeps each split half through the corresponding
 // half-disc bounding box. The intentional source pipe inside the bored hole
 // is excluded; unrelated fixed bodies and every actual carrier RHS remain.
 // This is conservative for diagonals. Common installed rail/collar placement
 // is handled by the explicit field-adjustment target, not independent room
 // setting losses on the joined parts. Their local manufacturing loss remains.
 const carrierBoxes=result.geometry.flatMap((g:any)=>g.members.map((m:any)=>({id:g.id+'/'+m.id,boxMm:[...m.pa.map((v:number,k:number)=>Math.min(v,m.pb[k])-m.size/2),...m.pa.map((v:number,k:number)=>Math.abs(v-m.pb[k])+m.size)]})))
 const collarRemoval=[-1,1].map(sign=>{
  const boxMm=[gx+(sign<0?-q.collarOuterRadiusMm-q.collarHalfWithdrawalMm:0),gy-q.collarOuterRadiusMm,gz-collarLength/2,q.collarOuterRadiusMm+q.collarHalfWithdrawalMm,2*q.collarOuterRadiusMm,collarLength]
  const constraints=[...fixed.map((o:any)=>({id:o.id,reserveMm:boxGap(boxMm,o.boxMm)-2*request.reference.settingsEachMm})),...carrierBoxes.map((o:any)=>({id:o.id,reserveMm:boxGap(boxMm,o.boxMm)-q.localManufacturingLossMm}))].sort((a,b)=>a.reserveMm-b.reserveMm)
  return{half:sign<0?'west':'east',sweptBoxMm:boxMm,governingKnownBody:constraints[0],minimumKnownBodyReserveMm:constraints[0]!.reserveMm,
   scope:'Nominal field-adjusted collar half translation, after collar bolts and jacket band are removed. The intentional central pipe/bore contact is not a collision. Collar screws/lugs, full human grip and temporary capture remain unqualified.'}
 })
 const c=Math.sqrt(1/3),contactPoints=[-1,1].flatMap(sx=>[-1,1].map(sz=>({pointMm:[gx+sx*size*c/2,north,gz+sz*size*c/2],areaMm2:size**2/4})))
 const sourceRearPlates=group.plates.filter((p:any)=>p.node==='wallG'&&p.pointMm[1]<(south+north)/2)
 if(sourceRearPlates.length!==1)throw Error('G_JOINT/exact-rear-plate-stock-required')
 const failures=[...holes.filter(h=>h.wallPierReserveMm<5||h.plateEdgeLigamentMm<5||h.shaftRadialClearanceMm<0).map(h=>'hole/'+h.id),...tools.filter(t=>t.minimumKnownBodyReserveMm<5||t.backingPanelApertureReserveMm<0||t.withdrawalLengthReserveMm<0).map(t=>'tool/'+t.id),...collarRemoval.filter(c=>c.minimumKnownBodyReserveMm<5).map(c=>'collar-removal/'+c.half),...(collar.fieldAdjustmentReserveMm<0||collar.jacketOpeningReserveMm<0?['collar-fit-target']:[])]
 return{geometry:{wallId:wall.id,coreMm:[south,north],finishedFacesMm:wall.finishedFaces,frontReferenceMm:[gx,north,gz],rearReferenceMm:[gx,rearHeadBearingYMm,gz],frontThreadPlaneYMm,rearHeadBearingYMm,bolts,contactPoints,sourceRearPlates,collar,collarRemoval,holes,tools,failures,
  accessScope:'Known source obstacles and rear bolt/socket withdrawal only; remove opposite/front lining access panels. Full opposite-room human/tool approach, threading, nut-block welds, insulation closure, capture and whole-rail removal remain unqualified.'},materials}
}
export function runGWallJointDevelopment(request:any,result:any){
 const {geometry,materials}=deriveGWallJointGeometry(request,result),cases:any[]=[]
 const Gaxes=[0,1,2].map(axis=>result.guideDOFs.findIndex((v:any)=>v[0]==='G'&&v[1]===axis))
 if(Gaxes.some(i=>i<0))throw Error('G_JOINT/same-explicit-G-seized-reference-required')
 for(const [law,value]of Object.entries(result.cases) as [string,any][]){
  const states=[['uniform',value],['collar-force',value.independentSignedChordThermal.gravityPressurePlusAttainingWitness],...value.independentSignedChordThermal.anchorCoreAttainingWitnesses.map((w:any)=>['anchor-'+w.kind,w.gravityPressurePlusAttainingWitness])]
  for(const [id,state]of states){const w=state.anchorCoreReferenceWrenchesN_Nm['high-wall-rail'].wallG;cases.push({id:law+'/'+id,referencePointMm:w.referencePointMm,receiverOnCarrierWrenchN_Nm:w.wrenchN_Nm,actualPipeOnGuideForceN:Gaxes.map(i=>state.pipeOnCarrierSelectedForcesN[i]),gravityApplied:true})}
 }
 const payload={schema:'had-G-wall-joint-request/1',choice:admitGWallJointChoice(request.choice.wallJoint),geometry,materials,cases,source:{carrierResultDigest:sha256SemanticFingerprint(result),carrierInputDigest:request.source.mechanicsInputDigest,scope:'Actual simultaneous loaded reference wrenches; no component-max wrench synthesis.'}}
 const r=JSON.parse(execFileSync('python',['-B',fileURLToPath(new URL('project/had/studies/plant_G_wall_joint.py',root))],{input:JSON.stringify(payload),encoding:'utf8',maxBuffer:8*1024*1024}))
 return{...r,reviewSvg:drawGWallJoint(request,result,geometry),stockAllocation:{existingOpposedGPlatesRemainInNativeSourceCut:true,rearPlateGravityRelocatedOnce:true,additionalWallHardwareAppliedInComponentOnly:true,collarStockKg:geometry.collar.stockKg,collarGravityAndJointStiffnessFedBackToCarrier:false},
  decision:geometry.failures.length?'CANDIDATE_GEOMETRY_REJECTED':'CONDITIONAL_COMPONENT_COMPARISON',
  remaining:'Conditional component only. Rigid plate/backing reference, head fixity, foundation/contact law, actual steel/thread/weld/pipe grip and thermal closure are unqualified. New hardware/collar mass and joint stiffness are not coupled into the carrier solve; no actual joint/receiver or operating acceptance follows.'}
}
