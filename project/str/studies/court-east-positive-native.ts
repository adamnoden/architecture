import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.js'
import {readCurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.js'
import {readSteelPrecastCase,runSteelPrecastCase} from '../../../compiler/reference-house/current-design/structural-steel-precast.js'
import {readBoundOccupiedServices} from '../../../compiler/reference-house/current-design/occupied-services.js'
import type {SteelPrecastSettings} from '../../../compiler/reference-house/current-design/steel-precast-kernel.js'
const read=(n:string)=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
type Rect=readonly [number,number,number,number]
type Box=readonly [number,number,number,number,number,number]
const rect=(a:readonly number[]):Rect=>{if(a.length!==4||!a.every(Number.isFinite)||a[0]>=a[2]||a[1]>=a[3])throw Error('Invalid native rectangle');return [a[0],a[1],a[2],a[3]]}
const area=(a:Rect,b:Rect)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
const gap=(a:Rect,b:Rect)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3])
/** Re-run actual /10 native floor; edits go through the admitted case rather than patching saved rectangles. */
export function readPositiveNativeStock(layoutEdit:Partial<SteelPrecastSettings['layout']>={}){
 const resolved=readCurrentDesignResolution(),request=readSteelPrecastCase(resolved)
 const settings={...request.comparison.settings,caseId:'rear-endplate-upper-envelope-core-budget',schema:'str-steel-precast-settings/10',serviceSpineSupport:'masonry-ns-east',camberReserveMm:25,rearEndPlate:read('rear-endplate-inputs.json'),upperWallEdits:read('upper-wall-termination-inputs.json'),upperEnvelopeCore:read('upper-envelope-core-inputs.json'),layout:{...request.comparison.settings.layout,...layoutEdit}}
 const result=runSteelPrecastCase(resolved,{...request.comparison,settings})
 const native=result.wholeFloorGravity
 if(native.status!=='computed-boundary-ledger'||!native.upperEnvelopeCoreStock)throw Error('Missing current /10 ledger')
 const stock={units:result.precastFloor.units.map(u=>({id:u.id,rect:rect(u.rect),type:u.type,direction:u.direction,bearings:u.bearings.map(b=>({supportId:b.supportId,nominalMm:b.nominalMm,afterPositionLossMm:b.afterPositionLossMm,centreMm:b.centreMm}))})),closures:result.precastFloor.closures.map(c=>({id:c.id,kind:c.kind,rect:rect(c.rect)})),zMm:[result.section.plankEndBottomMm,result.section.plankEndTopMm] as const}
 const seats=['portal-court/west','portal-court/east','portal-garden/west','portal-garden/east'].map(id=>{
  const pad=result.portalBearings.pads.find(p=>p.id===id),seat=native.locatedPadInterfaces.find(s=>s.padId===id)
  if(!pad||!seat?.planContactContained)throw Error('Missing actual seat '+id)
  return {id,wallId:pad.wallId,steelContact:rect(seat.beamContactXYXYMm),padRect:rect(seat.rectXYXYMm),padZ:[pad.bottomMm,pad.topMm],axis:seat.reactionXYMm}
 })
 const {house}=readBoundOccupiedServices(resolved),m=house.model as unknown as {archOpeningRegister:{FIRST:unknown[]},roofDevelopment:unknown}
 const geometry={arches:m.archOpeningRegister.FIRST,roof:m.roofDevelopment,seats,steelZ:[result.section.portalSteelBottomMm,result.section.portalSteelTopMm],firstFfl:result.vertical.firstFflMm,groundClear:result.vertical.groundCeilingMm}
 const source={schema:'str-positive-native-stock/1',basis:result.source,settings:{moduleWidthMm:result.settings.layout.moduleWidthMm,jointMm:result.settings.layout.jointMm},stock,geometry}
 return {...source,identity:digest(source)}
}
export type PositiveNativeStock=ReturnType<typeof readPositiveNativeStock>
export type AccessStock={id:string,box:Box,settingMm:number}
/** Finite conservative box against actual precast units AND actual native closure stock. An opening needs its own form design; no right to drill is inferred. */
export function compileNativeAccess(source:PositiveNativeStock,requests:AccessStock[],previous?:ReturnType<typeof nativeReceipts>){
 const {identity,...body}=source
 if(identity!==digest(body))throw Error('Stale native stock identity')
 if(!requests.length||new Set(requests.map(r=>r.id)).size!==requests.length)throw Error('Expected distinct candidate stock identities')
 const checks=requests.map(q=>{
  if(q.box.length!==6||!q.box.every(Number.isFinite)||![0,1,2].every(i=>q.box[i+3]>q.box[i])||!Number.isFinite(q.settingMm)||q.settingMm<20)throw Error('Malformed or weakened finite access stock')
  const b=q.box,d=q.settingMm,nominal=rect([b[0],b[1],b[3],b[4]]),expanded=rect([b[0]-d,b[1]-d,b[3]+d,b[4]+d])
  const zHit=b[2]-d<=source.stock.zMm[1]&&b[5]+d>=source.stock.zMm[0]
  const rows=(items:{id:string,rect:Rect}[])=>zHit?items.filter(u=>gap(expanded,u.rect)<=0).map(u=>({id:u.id,rect:u.rect,nominalOverlapMm2:area(nominal,u.rect),adverseOverlapMm2:area(expanded,u.rect),signedPlanMarginMm:gap(expanded,u.rect)})):[]
  const planks=rows(source.stock.units),closures=rows(source.stock.closures)
  return {id:q.id,box:q.box,settingMm:d,plankStockClear:planks.length===0,closureStockClear:closures.length===0,planks,closures,allStockClear:planks.length===0&&closures.length===0}
 })
 const receipts=nativeReceipts(source,requests,checks)
 const previousEvidence=previous?Object.entries(previous).map(([stage,receipt])=>({stage,state:receipt===receipts[stage as keyof typeof receipts]?'retained':'withdrawn'})):[]
 return {schema:'str-positive-native-access/1',sourceIdentity:identity,checks,receipts,previousEvidence,physicalAdmission:false,capacityAccepted:false}
}
function nativeReceipts(source:PositiveNativeStock,requests:AccessStock[],checks:unknown){return {floorAccess:digest([source.stock,requests,checks]),portalSeat:digest(source.geometry.seats),archAndRoof:digest([source.geometry.arches,source.geometry.roof]),ownerLevels:digest([source.geometry.firstFfl,source.geometry.groundClear,source.geometry.steelZ])}}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const result=readPositiveNativeStock(),bytes=JSON.stringify(result,null,2)+'\n',out=new URL('court-east-positive-native-source.json',import.meta.url)
 if(process.argv.includes('--write'))writeFileSync(out,bytes)
 else if(process.argv.includes('--check')){if(readFileSync(out,'utf8')!==bytes)throw Error('Current positive native stock receipt is stale')}
 else process.stdout.write(bytes)
}
