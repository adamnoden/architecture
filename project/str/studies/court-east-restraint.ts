import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readCurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.js'
import {readSteelPrecastCase,runSteelPrecastCase} from '../../../compiler/reference-house/current-design/structural-steel-precast.js'
import {compileCourtEastRestraint,courtEastSourceIdentity,type CourtEastSource,type Rect,type XY} from '../../../compiler/reference-house/structural-court-east-restraint.js'
const read=(name:string)=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
/** Same current /10 settings as the accepted seat rejection, not its archived loads or geometry. */
export function readCourtEastSource():CourtEastSource {
 const resolved=readCurrentDesignResolution(),request=readSteelPrecastCase(resolved)
 const result=runSteelPrecastCase(resolved,{...request.comparison,settings:{...request.comparison.settings,caseId:'rear-endplate-upper-envelope-core-budget',schema:'str-steel-precast-settings/10',serviceSpineSupport:'masonry-ns-east',camberReserveMm:25,rearEndPlate:read('rear-endplate-inputs.json'),upperWallEdits:read('upper-wall-termination-inputs.json'),upperEnvelopeCore:read('upper-envelope-core-inputs.json')}})
 const native=result.wholeFloorGravity,grid=read('current-house-grid.json')
 if(native.status!=='computed-boundary-ledger'||!native.upperEnvelopeCoreStock)throw new Error('Expected current /10 native ledger')
 const pad=result.portalBearings.pads.find(p=>p.id==='portal-court/east'),wall=result.geometry.floorSupportWalls.find(w=>w.id==='loggia-east-weather')
 const seat=native.locatedPadInterfaces.find(p=>p.padId==='portal-court/east')
 const host=result.precastFloor.units.find(u=>u.id==='east-gallery-north/P1'),core=native.upperEnvelopeCoreStock.walls.find(w=>w.id==='court-north')
 if(!pad||!wall||!seat?.planContactContained||!host||!core)throw new Error('Missing native court-east stock')
 const unit=(u:typeof host):CourtEastSource['floor']['host']=>({id:u.id,rect:u.rect,type:u.type,direction:u.direction,bearings:u.bearings.map(b=>({supportId:b.supportId,nominalMm:b.nominalMm,afterPositionLossMm:b.afterPositionLossMm,centreMm:b.centreMm}))})
 const upperWallStock=result.geometry.upperWalls.flatMap(w=>{
   if(w.a[0]===w.b[0])return [{id:'FIRST/'+w.id,rect:[w.core[0],Math.min(w.a[1],w.b[1]),w.core[1],Math.max(w.a[1],w.b[1])] as Rect}]
   if(w.a[1]===w.b[1])return [{id:'FIRST/'+w.id,rect:[Math.min(w.a[0],w.b[0]),w.core[0],Math.max(w.a[0],w.b[0]),w.core[1]] as Rect}]
   throw new Error('Unsupported upper-wall stock orientation')
 })
 const tuple=(v:readonly number[],n:number)=>{if(v.length!==n||!v.every(Number.isFinite))throw new Error('Invalid native finite coordinate');return v}
 const source:CourtEastSource={schema:'str-court-east-source/1',basis:result.source,
  portal:{id:'portal-court/east',end:{reactionXYMm:tuple(seat.reactionXYMm,2) as XY,steelContactXYXYMm:tuple(seat.beamContactXYXYMm,4) as Rect,padXYXYMm:tuple(seat.rectXYXYMm,4) as Rect,padTopZMm:pad.topMm,padBottomZMm:pad.bottomMm,wallCoreXMm:tuple(wall.core,2) as XY,wallExtentYMm:[wall.a[1],wall.b[1]]},steelTopZMm:result.section.portalSteelTopMm,steelBottomZMm:result.section.portalSteelBottomMm,sectionId:result.settings.sections.portal.id,section:result.settings.sections.portal},
  floor:{host:unit(host),neighbours:result.precastFloor.units.filter(u=>u.id!==host.id).map(unit),plankZMm:[result.section.plankEndBottomMm,result.section.plankEndTopMm],camberAndSettingMm:result.settings.camberReserveMm+result.settings.settingReserveMm,firstFflMm:result.vertical.firstFflMm,groundCeilingMm:result.vertical.groundCeilingMm},
  upperCoreRect:tuple(core.rectXYXYMm,4) as Rect,upperCoreId:core.id,upperWallStock,finishDepthMm:result.settings.plasterEachMm,
  lower:{heads:grid.heads,crossBeam:grid.crossBeams['court-NE'],courtGirder:grid.girders['court-E'],loggiaGirder:grid.girders['loggia-E'],historicalComparatorOnly:true}}
 return source
}
export function replayCourtEastRestraint(input:unknown=read('court-east-restraint-inputs.json')) {return compileCourtEastRestraint(readCourtEastSource(),input)}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const source=readCourtEastSource()
 if(process.argv.includes('--source-identity'))process.stdout.write(courtEastSourceIdentity(source)+'\n')
 else {
 const result=compileCourtEastRestraint(source,read('court-east-restraint-inputs.json')),bytes=JSON.stringify(result,null,2)+'\n',out=new URL('court-east-restraint-replay.json',import.meta.url)
 if(process.argv.includes('--check')){if(readFileSync(out,'utf8')!==bytes)throw new Error('Stale court-east replay receipt')}
 else if(process.argv.includes('--write'))writeFileSync(out,bytes)
 else process.stdout.write(bytes)
 }
}
