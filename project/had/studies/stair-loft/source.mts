import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {readGeorgianDesignSnapshot} from '../../../../compiler/reference-house/current-design/georgian-source.js'
import {readStairRouteDocument,compileEngineeringDocument} from '../../../../compiler/reference-house/current-design/engineering-document.js'
import {createNominalStairOccupationDefaults} from '../../../../compiler/reference-house/current-design/assemblies/stair-route-occupation.js'
import type {StairRouteGeometry} from '../../../../compiler/reference-house/current-design/stair-route.js'

assert.ok(process.argv[2],'provide the output directory')
const out=resolve(process.argv[2])
const save=(name:string, value:unknown)=>writeFileSync(join(out,name),JSON.stringify(value,null,2)+'\n')
const document=await readStairRouteDocument(readGeorgianDesignSnapshot())
const retained=await compileEngineeringDocument(document)
save('native.json',document)

// Recompute the separate nominal NORTH-200 reference from #1695; never adopt it here.
const original=document.stages.stairRoute.case
const stair:StairRouteGeometry['stair']={...original.stair,
  originXYMm:[original.stair.originXYMm[0],original.stair.originXYMm[1]+200],
  landingDepthMm:original.stair.landingDepthMm-200}
const run=(stair.risers/2-1)*stair.goingMm
const courtDoorId='GROUND/grand-court-entry-south'
const shift:Omit<StairRouteGeometry,'occupation'>={
  ...original,id:'HAD-NOMINAL-NORTH-200-LOFT-COMPOUND-REFERENCE',stair,
  aperture:{...original.aperture,rectanglesXYWHMm:[[...stair.originXYMm,2*stair.flightWidthMm+stair.wellGapMm,run+stair.landingDepthMm]]},
  openings:original.openings.map(o=>o.id===courtDoorId?{...o,swing:'right'}:o),
}
const defaults=createNominalStairOccupationDefaults(shift,original.occupation.furniture)
const proposed:StairRouteGeometry={...shift,occupation:{...defaults,doorStates:defaults.doorStates.map(o=>o.openingId===courtDoorId?{...o,state:'open'}:o)}}
const trial={...document,stages:{stairRoute:{case:proposed}}}
const resolved=await compileEngineeringDocument(trial)
assert.ok(retained.engineering.stairRoute&&resolved.engineering.stairRoute)
save('north200.json',trial)
save('basis.json',{baseline:retained.engineering.stairRoute,lower:resolved.engineering.stairRoute,withheld:resolved.manifest.filter(x=>x.applicability)})
