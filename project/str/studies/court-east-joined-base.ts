import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readCurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.js'
import {readSteelPrecastCase,runSteelPrecastCase} from '../../../compiler/reference-house/current-design/structural-steel-precast.js'
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.js'
import type {JoinedBaseSource} from '../../../compiler/reference-house/structural-court-east-joined-base.js'
import type {Rect,XY,Box} from '../../../compiler/reference-house/structural-court-east-restraint.js'
const read=(name:string)=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
const tuple=<T extends XY|Rect|Box>(v:readonly number[],n:number)=>{if(v.length!==n||!v.every(Number.isFinite))throw new Error('Missing finite native coordinate');return [...v] as unknown as T}
const localDomain:Rect=[7450,7950,8200,8500]
const touches=(a:readonly number[],b:Rect)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1]
/** Re-run the actual current /10 native ledger; do not import its archived summary or the prior comparison's loads. */
export function readJoinedBaseSource():JoinedBaseSource {
 const resolved=readCurrentDesignResolution(),request=readSteelPrecastCase(resolved)
 const r=runSteelPrecastCase(resolved,{...request.comparison,settings:{...request.comparison.settings,caseId:'rear-endplate-upper-envelope-core-budget',schema:'str-steel-precast-settings/10',serviceSpineSupport:'masonry-ns-east',camberReserveMm:25,rearEndPlate:read('rear-endplate-inputs.json'),upperWallEdits:read('upper-wall-termination-inputs.json'),upperEnvelopeCore:read('upper-envelope-core-inputs.json')}})
 const native=r.wholeFloorGravity
 if(native.status!=='computed-boundary-ledger'||!native.upperEnvelopeCoreStock||!native.envelopeReceiverPaths)throw new Error('Expected current native /10 whole-floor ledger and envelope routes')
 const stock=native.upperEnvelopeCoreStock
 const wall=r.geometry.floorSupportWalls.find(w=>w.id==='loggia-east-weather'),pad=r.portalBearings.pads.find(p=>p.id==='portal-court/east'),seat=native.locatedPadInterfaces.find(p=>p.padId==='portal-court/east')
 const court=stock.walls.find(w=>w.id==='court-north'),host=r.precastFloor.units.find(u=>u.id==='east-gallery-north/P1'),control=r.precastFloor.units.find(u=>u.id==='east-gallery/P4')
 const prior=read('court-east-restraint-replay.json'),priorInput=read('court-east-restraint-inputs.json')
 if(!wall||!pad||!seat?.planContactContained||!court||!host||!control||prior.source.basis.caseDigest!==r.source.caseDigest||prior.revision!==digest(priorInput))throw new Error('Missing current native bearing, wall, cell or exact previous comparison binding')
 const internalWalls=native.internalUpperWallInventory.walls.map(w=>({id:w.id,alongAxis:w.alongAxis as 0|1,extentMm:tuple<XY>(w.extentMm,2),coreMm:tuple<XY>(w.coreMm,2),faceFinishMm:tuple<XY>(w.faceFinishMm,2),lineKnM:w.lineKnM,normalCentroidMm:w.normalCentroidMm,heightBudgetMm:w.heightBudgetMm,grossPermanentKn:w.grossPermanentKn,grossCentroidXYMm:tuple<XY>(w.grossCentroidXYMm,2),
  routes:[...w.supported.map(s=>({kind:'native-floor-part' as const,receiverIds:[s.partId],extentMm:tuple<XY>(s.extentMm,2),forceKn:s.forceKn,atXYMm:tuple<XY>(s.atXYMm,2)})),...w.directRemainder.map(s=>({kind:'native-direct-remainder' as const,receiverIds:s.collinearReceiverCandidates,extentMm:tuple<XY>(s.extentMm,2),forceKn:s.permanentKn,atXYMm:tuple<XY>(s.atXYMm,2)}))]}))
 const floorStock=[...r.precastFloor.units.map(u=>({id:u.id,kind:'unit' as const,rect:tuple<Rect>(u.rect,4)})),...r.precastFloor.closures.map(u=>({id:u.id,kind:'closure' as const,rect:tuple<Rect>(u.rect,4)}))].filter(u=>touches(u.rect,localDomain))
 const pieces=court.pieces.map(p=>({id:p.id,rect:tuple<Rect>(p.rectXYXYMm,4),forceKn:p.permanentKn,atXYMm:tuple<XY>(p.atXYMm,2)}))
 const otherEnvelopeOwnedCells=stock.walls.filter(w=>w.id!=='court-north'&&w.id!=='court-east').flatMap(w=>w.pieces.filter(p=>touches(p.rectXYXYMm,localDomain)).map(p=>({wallId:w.id,id:p.id,rect:tuple<Rect>(p.rectXYXYMm,4),forceKn:p.permanentKn})))
 const east=stock.walls.find(w=>w.id==='court-east');if(!east)throw new Error('Missing native court-east terminal core')
 const eastEnvelope={id:east.id,rectXYXYMm:tuple<Rect>(east.rectXYXYMm,4),heightBudgetMm:stock.heightBudgetMm,weightKnM3:stock.weightKnM3,forceKn:east.permanentKn,firstMomentsKnm:tuple<XY>(east.permanentFirstMomentsKnm,2),pieces:east.pieces.map(p=>({id:p.id,rect:tuple<Rect>(p.rectXYXYMm,4),forceKn:p.permanentKn,atXYMm:tuple<XY>(p.atXYMm,2)})),routes:native.envelopeReceiverPaths.filter(p=>p.wallId==='court-east').map(p=>({pieceId:p.pieceId,receiverId:p.receiverId,kind:p.kind,forceKn:p.permanentKn,atXYMm:tuple<XY>(p.atXYMm,2)})),otherEnvelopeOwnedCells:[]}
 return {schema:'str-court-east-joined-base-source/1',basis:r.source,localDomain,
  envelope:{id:court.id,rectXYXYMm:tuple<Rect>(court.rectXYXYMm,4),heightBudgetMm:stock.heightBudgetMm,weightKnM3:stock.weightKnM3,forceKn:court.permanentKn,firstMomentsKnm:tuple<XY>(court.permanentFirstMomentsKnm,2),pieces,routes:native.envelopeReceiverPaths.filter(p=>p.wallId==='court-north').map(p=>({pieceId:p.pieceId,receiverId:p.receiverId,kind:p.kind,forceKn:p.permanentKn,atXYMm:tuple<XY>(p.atXYMm,2)})),otherEnvelopeOwnedCells},
  eastEnvelope,internalWalls,
  support:{portalContactRect:tuple<Rect>(seat.beamContactXYXYMm,4),portalTopZMm:r.section.portalSteelTopMm,padRect:tuple<Rect>(seat.rectXYXYMm,4),padTopZMm:pad.topMm,padBottomZMm:pad.bottomMm,
   wallId:wall.id,wallRect:[wall.core[0],Math.min(wall.a[1],wall.b[1]),wall.core[1],Math.max(wall.a[1],wall.b[1])],wallOpeningRangesMm:wall.holes.map(h=>tuple<XY>(h,2)),wallTopTrialZMm:r.section.topBearingSteelTopMm,wallTopBasis:"trial transfer plane from native section.topBearingSteelTopMm; actual wall-head bed unqualified",hostRect:tuple<Rect>(host.rect,4),plankZMm:[r.section.plankEndBottomMm,r.section.plankEndTopMm],firstFflMm:r.vertical.firstFflMm,groundCeilingMm:r.vertical.groundCeilingMm,camberAndSettingMm:r.settings.camberReserveMm+r.settings.settingReserveMm},
  floorStock,previousComparison:{revision:prior.revision,identity:digest(prior),opening:priorInput.opening.rectXYXYMm,trough:priorInput.trough.rectXYXYMm,cleat:priorInput.cleat.boxXYZXYZMm,
   oldBridge:priorInput.gravityBridge,unchangedTieReceiverReceipt:prior.receipts.find((p:{stage:string})=>p.stage==='receiver')},
  control:{id:control.id,rect:tuple<Rect>(control.rect,4),kind:control.type,permanentKn:control.permanentKn},nativeGravityIdentity:digest({origins:native.origins,terminalCuts:native.terminalCuts,audit:native.audit})}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const source=readJoinedBaseSource()
 if(process.argv.includes('--source'))process.stdout.write(JSON.stringify(source,null,2)+'\n')
 else {
  const {compileJoinedBase}=await import('../../../compiler/reference-house/structural-court-east-joined-base.js')
  const result=compileJoinedBase(source,read('court-east-joined-base-inputs.json')),bytes=JSON.stringify(result,null,2)+'\n',out=new URL('court-east-joined-base-replay.json',import.meta.url)
  if(process.argv.includes('--check')){if(readFileSync(out,'utf8')!==bytes)throw new Error('Stale court-east joined-base receipt')}
  else if(process.argv.includes('--write'))writeFileSync(out,bytes)
  else process.stdout.write(bytes)
 }
}
