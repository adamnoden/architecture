/** Fresh source join. G43 edit and all physical/selection holds retained. */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.js'
import {readCurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.js'
import {readBoundOccupiedServices} from '../../../compiler/reference-house/current-design/occupied-services.js'
import {readFittedStationSource,type FittedStationChoice} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-fitted-station.js'
import {readStudyLightingSection} from './study-lighting-occupied-section.js'
import {deriveStudyRoomLightingService,type ServiceChoice} from './room-lighting-service.js'
import {readLightingNicheSource,compareLightingNicheSource,verifyLightingNicheGeometry,type NicheBox,type NicheXY} from './room-lighting-niche-source.js'
import {compareNicheFitted,type NicheFittedChoice} from './room-lighting-niche-fitted.js'
import {compareNicheAccess,type NicheAccessChoice} from './room-lighting-niche-access.js'
import {bindFeederSupportSource} from './room-lighting-independent-feeder-support.js'
import type {FeederGeometryBasis} from './room-lighting-independent-feeder-geometry.js'
export const root=new URL('../../../',import.meta.url)
export const hash=(v:string|Buffer)=>createHash('sha256').update(v).digest('hex')
export const repoHash=(p:string)=>hash(readFileSync(new URL(p,root)))
const read=(p:string)=>JSON.parse(readFileSync(new URL(p,root),'utf8'))
const ias='project/ias/studies/'
const pair=(a:unknown):NicheXY=>{assert.ok(Array.isArray(a)&&a.length===2&&a.every(Number.isFinite));return [a[0],a[1]]}
const rect=(a:unknown):NicheBox=>{assert.ok(Array.isArray(a)&&a.length===4&&a.every(Number.isFinite)&&a[0]<a[2]&&a[1]<a[3]);return [a[0],a[1],a[2],a[3]]}
const xywh=(a:unknown):NicheBox=>{assert.ok(Array.isArray(a)&&a.length===4&&a.every(Number.isFinite));return rect([a[0],a[1],a[0]+a[2],a[1]+a[3]])}
type SectionInterval={readonly bottom:number,readonly top:number}
type NativeFeederModel={
 readonly void:readonly[number,number,number,number]
 readonly court:readonly[number,number,number,number]
 readonly shell:number;readonly envelope:number
 readonly protectedRoofClosureDomains:SectionInterval
 readonly sections:{readonly firstFloorRC:SectionInterval;readonly groundFloorRC:SectionInterval;readonly groundSupport:SectionInterval}
 readonly serviceMaintenanceFields:readonly {id:string,platform:readonly number[]}[]
 readonly protectedRoute:{readonly geometry:{readonly groundProtected:string}}
 readonly stairCarryVolume:{readonly requiredMinimum:number}
}
const G43='abe65cb438bec4fbaed0dccb9fe77ed6864fcfa4d70e685cdc4c4fb65ac7fe7e'
export function readIndependentFeederSource(){
 const previous=read(ias+'room-lighting-niche.results.json'),{identity,...old}=previous
 assert.equal(identity,G43,'Preserve exact G43 receipt')
 assert.equal(hash(JSON.stringify(old)),identity)
 for(const [p,h] of Object.entries(previous.sourceHashes))assert.equal(repoHash(p),h,'G43 stale source: '+p)
 assert.equal(previous.physicalAcceptance,false)
 const design=readCurrentDesignResolution(),study=readStudyLightingSection(),native=readBoundOccupiedServices(design)
 const ns=readLightingNicheSource(design,study),edit=compareLightingNicheSource(ns,previous.selected.edit)
 const g=verifyLightingNicheGeometry(edit.candidate)
 assert.equal(edit.identity,previous.selected.identity)
 assert.equal(g.geometryDigest,previous.selected.geometry.geometryDigest)
 assert.equal(edit.occupied.retainedOpeningAndProtectedRouteUnchanged,true)
 const service=deriveStudyRoomLightingService(study,read(ias+'room-lighting-service-inputs.json') as ServiceChoice)
 assert.equal(service.source.occupiedBindingDigest,native.binding.digest)
 const station=readFittedStationSource(study,service),product=read(ias+'room-lighting-fitted-station-inputs.json') as FittedStationChoice
 const fitted=compareNicheFitted(g,station,product,{...previous.inputs.fittedChoice,sourceGeometryDigest:g.geometryDigest} as NicheFittedChoice)
 const access=compareNicheAccess(g,{...previous.inputs.accessChoice,extraCloakServiceReservations:[{id:'parked-cloak-closure',boxMm:fitted.supply.terminalBoundary.offAxisClosureRestPlanMm}],extraStudyServiceReservations:[{id:'parked-study-front',boxMm:fitted.frontRest.restPlanMm}]} as NicheAccessChoice)
 assert.equal(fitted.applicabilityDigest,previous.selected.fitted.applicabilityDigest)
 assert.equal(access.applicabilityDigest,previous.selected.access.applicabilityDigest)
 assert.equal(fitted.status,'NICHE_LOCAL_AXIAL_AND_APPLIANCE_SCREEN_ONLY')
 assert.equal(access.status,'NICHE_CONDITIONAL_PLAN_RESERVATION')
 assert.equal(fitted.supply.upstream.straightLowTrial.dryWorkerCrossing?.northDeficitMm,185)
 const slider=access.door.surfaceSlidingReference!,board=fitted.supply.upstream.board
 assert.equal(slider.status,'SURFACE_SLIDE_PLAN_SCREEN_ONLY')
 assert.equal(fitted.supply.upstream.actualRenewableDryRoute,null)
 const m=native.house.model as unknown as NativeFeederModel
 assert.ok([m.shell,m.envelope,m.court[1],m.stairCarryVolume.requiredMinimum].every(n=>Number.isFinite(n)&&n>0),'IAS_FEEDER_NATIVE_SECTION_CHANGED')
 const vv=xywh(m.void),roof=m.protectedRoofClosureDomains,se=m.sections
 const strPath='project/str/studies/house-supports.json',str=read(strPath),bridge=str.entrance
 const strLineage=Object.entries(str.sources).map(([id,v])=>{const s=v as {path:string,sha256:string};const actual=repoHash(s.path);return {id,path:s.path,saved:s.sha256,actual,matches:actual===s.sha256}})
 const bridgeY=pair(bridge.bridge_finished_y),patches=[pair(bridge.finite_side_support_patches[0]),pair(bridge.finite_side_support_patches[1])] as const,axes=pair(bridge.short_side_member_support_axes_y)
 assert.equal(vv[3],bridgeY[0]);assert.equal(vv[0],patches[0][1]);assert.equal(vv[2],patches[1][0])
 const historicalBridgeMm=rect([vv[0],bridgeY[0],vv[2],bridgeY[1]])
 const currentCourtSouthFaceMm=m.court[1]-m.envelope
 const brect=rect([vv[0],bridgeY[0],vv[2],Math.min(bridgeY[1],currentCourtSouthFaceMm)])
 const physicalPath='project/str/studies/physical-slab-join.json'
 const physical=read(physicalPath)
 assert.equal((historicalBridgeMm[2]-historicalBridgeMm[0])*(historicalBridgeMm[3]-historicalBridgeMm[1])/1e6,physical.bridge_m2,'STR physical bridge area must agree with the live void and conditional STR span')
 const maintenance=m.serviceMaintenanceFields.filter(f=>['ground-WC','utility','kitchen'].includes(f.id)).map(f=>({id:'retained-maintenance-'+f.id,boxMm:xywh(f.platform)}))
 assert.deepEqual(maintenance.map(f=>f.id).sort(),['retained-maintenance-ground-WC','retained-maintenance-kitchen','retained-maintenance-utility'])
 const terminal=fitted.supply.terminalBoundary
 const basis:FeederGeometryBasis={sourceGeometryDigest:g.geometryDigest,boardStationMm:board.stationPlanMm,boardWorkingFieldMm:board.workingFieldPlanMm,voidXYXY:vv,groundCeilingMm:station.ceilingZ,firstFloorRCBottomMm:se.firstFloorRC.bottom,protectedRoofBottomMm:roof.bottom,maintenanceFields:maintenance,
  extraCloakReservations:[{id:'retained-cloak-terminal',boxMm:previous.inputs.fittedChoice.terminalCabinetPlanMm},{id:'parked-cloak-closure',boxMm:terminal.offAxisClosureRestPlanMm}],
  slide:{closedPanelMm:slider.closedPanelMm,parkedPanelMm:slider.parkedPanelMm,sweepMm:slider.wholeTranslationAndTrackEnvelopeMm,operatorStripMm:slider.operatorStripMm}}
 const support=bindFeederSupportSource({nativeSourceIdentity:digest({occupied:native.binding.digest,structure:repoHash(strPath),physical:repoHash(physicalPath),strLineage,niche:g.geometryDigest}),entranceVoidMm:vv,firstFloorBridgeMm:brect,firstFloorRcZMm:pair([se.firstFloorRC.bottom,se.firstFloorRC.top]),ordinaryCeilingZMm:station.ceilingZ,bridgeSideSupportPatchesXMm:patches,bridgeSupportAxesYMm:axes,groundFloorRcZMm:pair([se.groundFloorRC.bottom,se.groundFloorRC.top]),groundSupportZMm:pair([se.groundSupport.bottom,se.groundSupport.top]),protectedRoofZMm:pair([roof.bottom,roof.top]),
  boundaries:g.walls.map(w=>({id:w.id,aMm:w.a,bMm:w.b,coreIntervalMm:w.structuralCore,openingsMm:w.holes,role:['cloak-east','wc-west','service-spine','study-cloak-north','study-L-return','wc-north'].includes(w.id)?'retained room/protected or service boundary; current closure not qualified':'authored wall core; penetration/restoration not qualified'})),protectedRouteScope:m.protectedRoute.geometry.groundProtected})
 const compPath=ias+'lighting-component-references.json',components=read(compPath),i=components.circuitDesign.installation,mi=components.circuitDesign.cables['Pyrotenax2L2.5']
 const stock={diameterMm:mi.diameterMm,capDiameterMm:i.capOuterMm,capLengthMm:i.capLengthMm,radialAllowanceMm:i.guideEccentricityMm+i.guideRadialClearanceMm,coilRadiusMm:i.coilRadiusMm,coilPitchMm:i.coilPitchMm,coilTurns:i.coilTurns,coilFootprintMm:i.coilFootprintMm,coilStackMm:i.coilStackMm}
 const conventionalStock={outerWHMm:pair(product.conventionalCable.outerMaxWHMm),radiusMultiple:product.conventionalCable.minBendDiameterMultiple}
 const historicalInventoryPath=ias+'pecolift-static-reference.py'
 assert.ok(readFileSync(new URL(historicalInventoryPath,root),'utf8').includes('GROSS=(1697.5,8987.5,705,1075)'))
 const sourceHashes=Object.fromEntries([...new Set([...Object.keys(previous.sourceHashes),ias+'room-lighting-niche.results.json',strPath,physicalPath,...strLineage.map(s=>s.path),compPath,historicalInventoryPath,'project/mat/studies/whole-house-service-baseline.json','project/had/studies/water-replan.json'])].sort().map(p=>[p,repoHash(p)]))
 const local={receipt:identity,sourceEdit:edit.edit,editIdentity:edit.identity,geometryDigest:g.geometryDigest,localFitted:fitted.status,localAccess:access.status,fittedDigest:fitted.applicabilityDigest,accessDigest:access.applicabilityDigest,lowTrial:fitted.supply.upstream.straightLowTrial,terminal:terminal.installedCabinetReservationMm,closureRest:terminal.offAxisClosureRestPlanMm,board,slideStatus:slider.status,escapeReserveMm:access.globalEscape.recordedReserveMm,retainedStairAndProtectedRoute:true,physicalAcceptance:false as const}
 const body={schema:'ias-independent-feeder-source/1',nativeBinding:native.binding.digest,nativeIdentities:native.binding.identities,sourceHashes,strLineage,structureScope:'Historical STR finite bridge and geometric side patch references joined to actual occupied void and section. No fresh structural qualification; stale inputs shown explicitly.',historicalBridgeMm,currentCourtSouthFaceMm,historicalBridgeNorthEdgeExcessMm:historicalBridgeMm[3]-brect[3],historicalBridgeAreaM2:physical.bridge_m2,geometry:g,basis,support,local,stock,conventionalStock,platform:{optimisticSquareMm:i.platformFootprintMm,deckMm:i.platformDeckMm,standingHeightMm:i.standingBodyHeightMm,shoulderMm:i.upperShoulderMm,reachMm:i.reachMm,historicalInventoryXYMm:[1075,705] as const},houseShellMm:m.shell,externalFinishMm:m.envelope,requiredCarryHeadroomMm:m.stairCarryVolume.requiredMinimum,receiverLengthMm:fitted.capture.receiverLengthMm,receiverWidthMm:previous.inputs.accessChoice.receiverWidthMm,clearanceMm:previous.inputs.accessChoice.minimumAccessGapMm}
 return {...body,identity:digest(body)}
}
export type IndependentFeederSource=ReturnType<typeof readIndependentFeederSource>
export function verifyIndependentFeederSource(s:IndependentFeederSource,expected:string){
 const {identity,...body}=s
 if(identity!==expected||identity!==digest(body)||s.geometry.geometryDigest!==s.basis.sourceGeometryDigest||s.geometry.geometryDigest!==s.local.geometryDigest)throw Error('IAS_INDEPENDENT_FEEDER_STALE_SOURCE')
 verifyLightingNicheGeometry(s.geometry)
 return s
}
