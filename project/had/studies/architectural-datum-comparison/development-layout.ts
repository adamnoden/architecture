import {admitDesignSnapshot} from '../../../../compiler/reference-house/current-design/snapshot.js'
import {createNorthCorridorCandidate} from '../north-corridor/source.js'
/** Owner-directed, deliberately unadopted common wall geometry.
 * No facade aperture centre/width changed here. Principal raw door comparison narrows 1050→975 at axis8610 to remove the cap overlap (not a fitted door). All junction endpoints and room
 * bounds rederive from the same three wall axes; 194 is a comparison band,
 * not an accepted classified assembly. */
export function developmentLayout(){
 const base=createNorthCorridorCandidate(),first=base.storeys.FIRST
 const y=(v:number)=>v===2650?2750:v===3850?3950:v
 const point=(p:readonly [number,number])=>[p[0],y(p[1])] as const
 const boxes=first.rooms.map(r=>({...r,boxes:r.boxes.map(b=>({...b,y:y(b.y),depth:y(b.y+b.depth)-y(b.y)}))}))
 const partitions=first.partitions.map(w=>({...w,from:point(w.from),to:point(w.to)}))
 return admitDesignSnapshot({...base,source:{kind:'contrast-specimen',id:'SPECIMEN-RC3675-DEVELOPMENT',state:'candidate'},
 assemblies:base.assemblies.map(a=>a.role==='partition'?{...a,depthMm:194}:a),
 storeys:{...base.storeys,FIRST:{...first,rooms:boxes,partitions,openings:first.openings.map(o=>o.id==='FIRST/principal-door'?{...o,widthMm:975}:{...o})}}})
}

export function developmentWalls(snapshot=developmentLayout()){
 const depth=snapshot.assemblies.find(a=>a.role==='partition')!.depthMm
 return snapshot.storeys.FIRST.partitions.map(w=>{
  const axis=w.from[1]===w.to[1]?'x' as const:'y' as const,i=axis==='x'?0:1,j=1-i,at=w.from[j]
  return {id:w.id,axis,lo:Math.min(w.from[i],w.to[i]),hi:Math.max(w.from[i],w.to[i]),band:[at-depth/2,at+depth/2] as const,holes:snapshot.storeys.FIRST.openings.filter(a=>a.hostWallId===w.id).map(a=>[a.centreMm-a.widthMm/2,a.centreMm+a.widthMm/2] as const)}
 })
}
