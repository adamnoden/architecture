import {sha256SemanticFingerprint,stableJsonStringify} from '../../../../compiler/core/identity.js'
import {prepareCurrentDesignCompile} from '../../../../compiler/reference-house/current-design/compile.js'
import {producerManifest} from './provenance.js'
import {datum} from './source.js'
import {developmentBasis} from './development-basis.js'
import {developRooms} from './development-rooms.js'
import {developMatRoof,matRoofSources} from './development-mat-roof.js'
import {developRc} from './development-rc.js'

const root='project/had/studies/architectural-datum-comparison/'
export function coordinatedDevelopment(){
 const b=developmentBasis()
 // All lane computations take the same recompiled 194 mm partition basis.
 const c={...b.c,data:{...b.c.data,upperWalls:b.upperWalls,development:b.development}}
 const rooms=developRooms(b.model,{data:c.data,snapshot:{storeys:{FIRST:{rooms:c.snapshot.storeys.FIRST.rooms.map(r=>({...r,boxes:r.boxes.map(b=>({...b}))}))}}}}),matRoof=developMatRoof(b.model,b.upperWalls,c.data.roof,rooms),rc=developRc(b.model,datum,9205,b.dimensions.partition)
 // Candidate selected geometry only. Alternative emitter territory/sill proposals
 // remain separate in the room result; no adopted operating register is claimed.
 const apertures=c.data.apertures.map(a=>{
  if(a.id==='GROUND-west-window-2')return {...a,sill:1875}
  const e=rooms.emitters.find((e:any)=>e.aperture===a.id)
  return e&&Number.isFinite(e.selectedSill)?{...a,sill:e.selectedSill}:a
 })
 const data={...c.data,apertures,development:c.data.development,coordinationDevelopment:{dimensions:b.dimensions,rooms,matRoof,rc,
   originalApertures:c.data.apertures,doorTrial:{id:'FIRST/principal-door',priorWidth:1050,width:975,axis:8610,gap:b.dimensions.doorCapGap},status:'COORDINATED DEVELOPMENT GEOMETRY — physical, engineering, classification and publication admission withheld'},
  reservations:[...c.data.reservations,'194 comparison partitions and shifted rooms; actual wall and head assembly not admitted',
    'Emitter and stair sill comparisons, operating and renewal paths held','MAT rerouting and closure envelopes only; no classified head, receiver or AVCL admission','28 RC receiving paths retained individually held']}
 const plan50=prepareCurrentDesignCompile(c.snapshot).plans({scaleDenominator:50})
 const extras=[...Object.keys(c.producers.sources),...rc.extraSources,...rooms.extraSources,...matRoofSources,root+'development-rc-native.py',root+'development-layout.ts',root+'development-basis.ts',root+'development-source.ts',root+'development-drawing.ts',root+'development-render.ts']
 const producers=producerManifest(extras)
 const basis={schema:'architectural-coordinated-development/1',prior:'56dfb4f74a792fa0ea9984480da1ef62159097b4',data,snapshot:c.snapshot,compiled:c.compiled,plan50,producers,status:'HOLD',physicalAcceptance:false}
 return {...basis,digest:sha256SemanticFingerprint(basis)}
}
export type Development=ReturnType<typeof coordinatedDevelopment>
export function verifyDevelopment(c:Development){
 const fresh=coordinatedDevelopment()
 if(stableJsonStringify(c)!==stableJsonStringify(fresh))throw Error('Stale or substituted coordinated development geometry or producer manifest')
 return fresh
}
