import {readFileSync} from 'node:fs'
import {resolveCurrentDesign} from '../compiler/reference-house/current-design/resolve.js'
import {compileRoomLighting,compareRoomLightingResults} from '../compiler/reference-house/current-design/assemblies/room-lighting.js'
try{
  const [argument,...extra]=process.argv.slice(2)
  if(!argument||extra.length)throw new Error('Usage: compile-room-lighting.ts REQUEST.json|-')
  const request:unknown=JSON.parse(readFileSync(argument==='-'?0:argument,'utf8'))
  if(!request||typeof request!=='object'||!('schema' in request)||request.schema!=='ias-room-lighting-request/1'||!('design' in request)||!('lighting' in request)||Object.keys(request).some(k=>!['schema','design','lighting','previous','occupiedLighting','occupiedVariant'].includes(k)))throw new Error('Expected explicit versioned current-design and room-lighting inputs')
  const resolved=resolveCurrentDesign(request.design),result=compileRoomLighting(resolved,request.lighting)
  let comparison:ReturnType<typeof compareRoomLightingResults>|null=null
  if('previous' in request){const p=request.previous
    if(!p||typeof p!=='object'||!('design' in p)||!('lighting' in p)||Object.keys(p).length!==2)throw new Error('Previous input must provide exact prior design and lighting case, not a cached result')
    comparison=compareRoomLightingResults(compileRoomLighting(resolveCurrentDesign(p.design),p.lighting),result)
  }
  let occupied=null
  if('occupiedVariant' in request&&!('occupiedLighting' in request))throw new Error('Occupied edit requires explicit occupied lighting case')
  if('occupiedLighting' in request) {
    const {compileOccupiedRoomLighting}=await import('../compiler/reference-house/current-design/assemblies/room-lighting-occupied.js')
    occupied=compileOccupiedRoomLighting(resolved,request.occupiedLighting,('occupiedVariant' in request?request.occupiedVariant:undefined) as Parameters<typeof compileOccupiedRoomLighting>[2])
  }
  process.stdout.write(JSON.stringify({...result,comparison,occupied},null,2)+'\n')
}catch(error){process.stderr.write((error instanceof Error?error.message:String(error))+'\n');process.exitCode=1}
