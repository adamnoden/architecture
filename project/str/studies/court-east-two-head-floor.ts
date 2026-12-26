/** G124 candidate floor boundary: newly manufactured units, not cutting
 * prestressed stock. Native /10 reactions are baseline only. Edited floor
 * uses current uniform G/Q budget, not new product or foundation approval. */
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.js'
import {readCurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.js'
import {readSteelPrecastCase,runSteelPrecastCase} from '../../../compiler/reference-house/current-design/structural-steel-precast.js'
import {signedSimpleBeamStatics} from '../../../compiler/reference-house/current-design/beam-statics-kernel.js'
import type {SteelPrecastSettings} from '../../../compiler/reference-house/current-design/steel-precast-kernel.js'
const read=(name:string)=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
const close=(a:number,b:number)=>Math.abs(a-b)<1e-7
const ids=['over-loggia/P1','north-west-inner/P1'] as const
type Edit=Partial<Pick<SteelPrecastSettings,'imposedLoadKnM2'|'finishLoadKnM2'>>
type Rect=readonly [number,number,number,number]
const area=(r:Rect)=>(r[2]-r[0])*(r[3]-r[1])/1e6
const separation=(a:Rect,b:Rect)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3])
const containment=(a:Rect,b:Rect)=>Math.min(b[0]-a[0],b[1]-a[1],a[2]-b[2],a[3]-b[3])
export function readTwoHeadFloorNative(edit:Edit={}){
 for(const [k,v] of Object.entries(edit))assert(['imposedLoadKnM2','finishLoadKnM2'].includes(k)&&Number.isFinite(v)&&v>0,'Unsupported load edit')
 const resolved=readCurrentDesignResolution(),request=readSteelPrecastCase(resolved)
 const settings:SteelPrecastSettings={...request.comparison.settings,caseId:'rear-endplate-upper-envelope-core-budget',schema:'str-steel-precast-settings/10',serviceSpineSupport:'masonry-ns-east',camberReserveMm:25,rearEndPlate:read('rear-endplate-inputs.json'),upperWallEdits:read('upper-wall-termination-inputs.json'),upperEnvelopeCore:read('upper-envelope-core-inputs.json'),...edit}
 const run=runSteelPrecastCase(resolved,{...request.comparison,settings}),g=run.wholeFloorGravity
 assert(g.status==='computed-boundary-ledger','Native gravity unresolved')
 const units=ids.map(id=>{const unit=run.precastFloor.units.find(u=>u.id===id),p=g.envelopeFloorProductDemands?.find(v=>v.id===id)
   assert(unit&&p,'Missing actual floor product '+id)
   return {id,rect:unit.rect as Rect,lengthMm:unit.lengthMm,permanentKn:unit.permanentKn,variableKn:unit.variableKn,bearings:unit.bearings,product:p}
 })
 const saved=read('steel-precast-upper-envelope-core.json'),currentCase=run.source.caseDigest===saved.source.caseDigest
 if(currentCase)assert.equal(digest(g),saved.fullLedgerSemanticSha256,'Matching case with stale product ledger')
 const u=units[0],p=u.product
 assert(p.envelopePieceIds.length===0&&close(p.permanent.totalKn,u.permanentKn)&&close(p.variable.totalKn,u.variableKn)&&
  close(p.permanent.reactionsKn[0],p.permanent.reactionsKn[1])&&close(p.variable.reactionsKn[0],p.variable.reactionsKn[1]),'Non-uniform actions require new native floor model')
 const prior=read('court-east-positive-native-source.json'),grid=read('current-house-grid.json'),holder=read('court-east-collector-loaded-replay.json')
 const pad=holder.lowerGeometry.find((v:{id:string})=>v.id==='portal-court/west')
 assert.deepEqual(prior.stock.units.find((x:{id:string})=>x.id===u.id).rect,u.rect,'Floor reference geometry changed')
 const body={schema:'str-court-east-two-head-floor-native/1',caseDigest:run.source.caseDigest,ledgerDigest:digest(g),currentCase,units,stock:{units:run.precastFloor.units.map(x=>({id:x.id,rect:x.rect})),closures:run.precastFloor.closures.map(x=>({id:x.id,kind:x.kind,rect:x.rect})),z:[run.section.plankEndBottomMm,run.section.plankEndTopMm]},
  settings:{permanentFactor:settings.permanentFactor,variableFactor:settings.variableFactor,plankSelfWeightKnM2:settings.plankSelfWeightKnM2,finishLoadKnM2:settings.finishLoadKnM2,imposedLoadKnM2:settings.imposedLoadKnM2,bearingToleranceEachMm:settings.bearingToleranceEachMm},
  grid:{girder:grid.girders['loggia-W'],heads:grid.heads.filter((v:{id:string})=>['P28','P29','P25'].includes(v.id))},pad:{box:pad.pad as Rect,z:pad.padZ},unrelated:units[1]}
 return {...body,identity:digest(body)}
}
type Source=ReturnType<typeof readTwoHeadFloorNative>
export const defaultFloorChoice={slotWidthMm:226.25,splitSouthEndYmm:8857.5,jointMm:10,neckYmm:9100,neckXmm:4396.25,neckWidthMm:60,neckDepthMm:160,settingEachMm:20,motionMm:4,toeMm:4}
type Choice=typeof defaultFloorChoice
type Receipts={geometry:string;introducedStripDuty:string;newFloorActions:string;oldWholeHouse:string|null;unrelatedWest:string}
export function compileTwoHeadFloor(source:Source,c:Choice=defaultFloorChoice,previous?:Receipts){
 const {identity,...body}=source;assert.equal(identity,digest(body),'Stale native floor identity')
 assert(Object.values(c).every(Number.isFinite)&&c.settingEachMm>=20&&c.motionMm>=3&&c.toeMm>=4&&c.jointMm>0&&c.neckWidthMm>0&&c.neckDepthMm>0,'Invalid floor trial')
 const [u,west]=source.units,[x0,y0,x1,y1]=u.rect,oldGap=x0-west.rect[2],newX=west.rect[2]+c.slotWidthMm
 assert(newX>x0&&newX<x1&&c.splitSouthEndYmm>y0&&c.splitSouthEndYmm+c.jointMm<y1,'Unviable new manufactured units')
 const oldBear=u.bearings.map(b=>b.nominalMm);assert(oldBear.every(v=>v===100),'Unreviewed existing bearing')
 const south:Rect=[x0,y0,x1,c.splitSouthEndYmm],north:Rect=[newX,c.splitSouthEndYmm+c.jointMm,x1,y1]
 const closure:Rect=[x0,south[3],x1,north[1]],newStrip:Rect=[newX,north[1],newX+oldBear[0],north[3]]
 // Preserve the entire source floor area in the accounting: new shorter
 // panel, field joint, new occupied boundary band. Neither omitted band
 // receives a fictitious zero-weight/use/closure assumption.
 const steppedBand:Rect=[x0,north[1],newX,north[3]],areaResidual=area(u.rect)-area(south)-area(north)-area(closure)-area(steppedBand)
 assert(close(areaResidual,0),'Floor partition area does not conserve')
 const uniformG=u.permanentKn/area(u.rect),uniformQ=u.variableKn/area(u.rect)
 assert(close(uniformG,source.settings.plankSelfWeightKnM2+source.settings.finishLoadKnM2)&&close(uniformQ,source.settings.imposedLoadKnM2),'Unexpected native area load')
 const panel=(id:string,r:Rect)=>{
   const length=r[2]-r[0],width=r[3]-r[1],bearingCentres:[number,number]=[50,length-50]
   const analysis=(gf:number,qf:number)=>signedSimpleBeamStatics(length,[{fromMm:0,toMm:length,knM:(gf*uniformG+qf*uniformQ)*width/1000}],[],bearingCentres).summary
   return {id,rect:r,widthMm:width,lengthMm:length,bearingNominalMm:[100,100],afterPositionLossMm:100-source.settings.bearingToleranceEachMm,
    G:analysis(1,0),Q:analysis(0,1),ULS:analysis(source.settings.permanentFactor,source.settings.variableFactor),manufacturedNewUnit:true,productAndPrestressResistanceAccepted:false}
 }
 const panels=[panel('over-loggia/P1/south-new',south),panel('over-loggia/P1/north-new',north)]
 const allowance=2*c.settingEachMm+c.motionMm+c.toeMm
 const g=source.grid.girder
 assert(g.axis==='y','Unsupported girder orientation')
 const girder:Rect=[g.datum-g.width/2,g.extent[0],g.datum+g.width/2,g.extent[1]]
 const neck:Rect=[c.neckXmm-c.neckWidthMm/2,c.neckYmm-c.neckDepthMm/2,c.neckXmm+c.neckWidthMm/2,c.neckYmm+c.neckDepthMm/2]
 const stock=[...source.stock.units.filter(x=>x.id!==u.id),...source.stock.closures,...panels.map(p=>({id:p.id,rect:p.rect})),{id:'new-transverse-closure',rect:closure}]
 const floorChecks=stock.map(p=>({id:p.id,nominalMm:separation(p.rect,neck),marginMm:separation(p.rect,neck)-allowance})).sort((a,b)=>a.marginMm-b.marginMm)
 const wholeStrip:Rect=[newX,y0,newX+100,y1]
 const reserve={neckFloorMm:floorChecks[0].marginMm,stripToNeckMm:separation(newStrip,neck)-allowance,stripWithinGirderMm:containment(girder,newStrip)-allowance,
  stripToExistingPadMm:separation(source.pad.box,newStrip)-allowance,wholeLengthStripToExistingPadMm:separation(source.pad.box,wholeStrip)-allowance}
 const geometry={oldFloorRect:u.rect,westFloorRect:west.rect,oldGapMm:oldGap,newGapMm:c.slotWidthMm,neck,panels:panels.map(p=>({id:p.id,rect:p.rect})),closure,steppedBand,newStrip,girder,wholeStrip,pad:source.pad.box,padZ:source.pad.z,
  stripTrialZ:[-180,source.stock.z[0]],floorZ:source.stock.z,settingMotionToeAllowanceMm:allowance,stockCountBefore:source.stock.units.length+source.stock.closures.length,stockCountAfter:stock.length,floorChecks,reserve,
  fitAtFloorOnly:Math.min(reserve.neckFloorMm,reserve.stripToNeckMm,reserve.stripWithinGirderMm,reserve.stripToExistingPadMm)>0}
 const omitted=(r:Rect)=>({rect:r,areaM2:area(r),GKn:area(r)*uniformG,QKn:area(r)*uniformQ,ULSKn:area(r)*(uniformG*source.settings.permanentFactor+uniformQ*source.settings.variableFactor),receivingPathHeld:true})
 const duties={panels,closure:omitted(closure),steppedBoundary:omitted(steppedBand),removedAreaResidualM2:areaResidual,stripOwnWeightAndLateralDesignHeld:true,newGirderRedistributionHeld:true}
 const receipts:Receipts={geometry:digest(geometry),introducedStripDuty:digest({north:panels[1],strip:newStrip,heads:source.grid.heads}),newFloorActions:digest(duties),oldWholeHouse:null,unrelatedWest:digest(source.unrelated)}
 const invalidated=previous?Object.keys(receipts).filter(k=>previous[k as keyof Receipts]!==receipts[k as keyof Receipts]):[]
 return {schema:'str-court-east-two-head-floor-comparison/1',sourceIdentity:identity,nativeCaseDigest:source.caseDigest,nativeLedgerDigest:source.ledgerDigest,currentNativeBaseline:source.currentCase,
  baselineNativeLedger:{wholePanel:u,unrelatedWest:source.unrelated},choice:c,geometry,duties,receipts,invalidated,
  withdrawn:['Existing over-loggia/P1 prestressed product and its unchanged reaction as a design for the revised floor','Whole-house load interaction for the changed floor','Rib, head, cap, girder and site resistance','Finite closure, manufacture, weather and fire continuity'],physicalAcceptance:false}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=compileTwoHeadFloor(readTwoHeadFloorNative()),out=JSON.stringify(result,null,2)+'\n',target=new URL('court-east-two-head-floor-replay.json',import.meta.url)
 if(process.argv.includes('--write'))writeFileSync(target,out)
 else if(process.argv.includes('--check'))assert.equal(readFileSync(target,'utf8'),out,'Stale floor candidate replay')
 else console.log(out)
}
