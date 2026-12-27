import {candidate,datum} from './source.js'
import {developmentLayout,developmentWalls} from './development-layout.js'
import {readBoundOccupiedServices} from '../../../../compiler/reference-house/current-design/occupied-services.js'
import {readCurrentDesignResolution} from '../../../../compiler/reference-house/current-design/resolve.js'
import {developSection} from './section-development.js'
export function developmentBasis(){
 const raw=developmentLayout()
 const c=candidate(datum,raw)
 const model=readBoundOccupiedServices(readCurrentDesignResolution()).house.model
 const upperWalls=developmentWalls(c.snapshot)
 const previous=c.data.development
 const development=developSection(model,datum,c.data.apertures.filter(o=>o.level==='FIRST'),upperWalls,c.data.roof)
 const partition=c.snapshot.assemblies.find(a=>a.role==='partition')!.depthMm
 const wall=(id:string)=>upperWalls.find(w=>w.id==='FIRST/'+id)!
 const frontNorth=wall('bed2-north').band[0]
 const ensuiteClear=wall('small-ensuite-north').band[0]-wall('bed3-north').band[1]
 const dimensions={partition,frontClear:frontNorth-c.data.upperEnvelope,ensuiteClear,sideJambs:c.data.junctions.map(j=>({...j,actualGap:-j.occupiedBandOverlap})),corridorClear:wall('north-corridor-wall').band[0]-(c.data.envelope.court.y+c.data.envelope.court.depth+c.data.upperEnvelope),doorCapGap:wall('north-corridor-east-cap').band[0]-wall('north-corridor-wall').holes.find(h=>h[0]<8610&&h[1]>8610)![1]}
 return {c,model,upperWalls,previous,development,dimensions}
}
