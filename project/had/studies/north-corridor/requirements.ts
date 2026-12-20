import type { PlanRequirements } from '../../../../compiler/reference-house/current-design/plan-requirements.js'
import { readGeorgianDesignSnapshot } from '../../../../compiler/reference-house/current-design/georgian-source.js'
import type { DesignSnapshot, StoreyObjectId } from '../../../../compiler/reference-house/current-design/snapshot.js'
import { createNorthCorridorCandidate, northCorridorIds as ids } from './source.js'

const wardrobeEastWall = 'FIRST/wardrobe-east'
const wardrobeNorthWall = 'FIRST/wardrobe-north'
const wardrobeDoor = 'FIRST/wardrobe-door'
const wardrobe = 'FIRST/U-WIC'

type Box = DesignSnapshot['storeys']['FIRST']['rooms'][number]['boxes'][number]

function requiredReturn(hall: Box, bedrooms: readonly Box[], side: 'west' | 'east', wallId: StoreyObjectId) {
  const x = side === 'west' ? hall.x : hall.x + hall.width
  const spans = bedrooms.filter(box => side === 'west' ? box.x + box.width === x : box.x === x)
    .map(box => [Math.max(hall.y, box.y), Math.min(hall.y + hall.depth, box.y + box.depth)] as const)
    .filter(([lo, hi]) => hi > lo)
  if (spans.length !== 1) throw new Error(`Selected north hall and bedroom reservations no longer define one ${side} privacy span`)
  return { wallId, fromMm: [x, spans[0][0]], toMm: [x, spans[0][1]] } as const
}

/** Owner-selected room and threshold obligations, independent of the design being checked. */
export function readNorthCorridorRequirements(): PlanRequirements {
  const reference = readGeorgianDesignSnapshot()
  const selected = createNorthCorridorCandidate()
  const rooms = new Map(selected.storeys.FIRST.rooms.map(room => [room.id, room.boxes]))
  const hall = rooms.get(ids.hall)
  const bedroom4 = rooms.get(ids.bedroom4)
  const principal = rooms.get(ids.principal)
  const sourceWalls = new Map(reference.storeys.FIRST.partitions.map(wall => [wall.id, wall]))
  const divider = sourceWalls.get(ids.rearDivider)
  const westShoulder = sourceWalls.get(ids.westShoulder)
  const eastShoulder = sourceWalls.get(ids.eastShoulder)
  if (hall?.length !== 1 || !bedroom4 || !principal || !divider || !westShoulder || !eastShoulder) throw new Error('Selected first-floor reservations are missing')
  const west = requiredReturn(hall[0], bedroom4, 'west', ids.westReturn)
  const east = requiredReturn(hall[0], principal, 'east', ids.eastCap)
  return {
    level: 'FIRST',
    absent: [wardrobe, wardrobeEastWall, wardrobeNorthWall, wardrobeDoor],
    roomInventory: [...reference.storeys.FIRST.rooms.map(room => room.id).filter(id => id !== wardrobe), ids.hall],
    court: reference.envelope.court,
    closedWalls: [
      { ...west, joins: [{ end: 'from', wallId: ids.westShoulder }, { end: 'to', wallId: ids.wall }] },
      { ...east, joins: [{ end: 'from', wallId: ids.eastShoulder }, { end: 'to', wallId: ids.wall }] },
      { wallId: ids.wall, fromMm: west.toMm, toMm: east.toMm, allowedOpenings: [ids.bedroom4Door, ids.principalDoor] },
      { wallId: ids.rearDivider, fromMm: [divider.from[0], west.toMm[1]], toMm: divider.to, joins: [{ end: 'from', wallId: ids.wall }] },
      { wallId: ids.westShoulder, fromMm: westShoulder.from, toMm: west.fromMm },
      { wallId: ids.eastShoulder, fromMm: east.fromMm, toMm: eastShoulder.to, allowedOpenings: [ids.enSuiteDoor] },
    ],
    roomThresholds: [
      { roomId: ids.bedroom4, doors: [{ openingId: ids.bedroom4Door, adjoiningRoomId: ids.hall }] },
      { roomId: ids.principal, doors: [{ openingId: ids.principalDoor, adjoiningRoomId: ids.hall }, { openingId: ids.enSuiteDoor, adjoiningRoomId: ids.enSuite }] },
      { roomId: ids.enSuite, doors: [{ openingId: ids.enSuiteDoor, adjoiningRoomId: ids.principal }] },
    ],
  }
}
