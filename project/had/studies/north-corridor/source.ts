import { readGeorgianDesignSnapshot } from '../../../../compiler/reference-house/current-design/georgian-source.js'
import {
  admitDesignSnapshot,
  type DesignSnapshot,
  type StoreyObjectId,
} from '../../../../compiler/reference-house/current-design/snapshot.js'

type First = DesignSnapshot['storeys']['FIRST']
type XY = First['partitions'][number]['from']
type Box = First['rooms'][number]['boxes'][number]

// Set-out reconstructed against the Rev 02 grid from the owner's 20 December plan.
// Centres of the end returns are authored here. The selected board is diagrammatic.
const northWallY = 9205
const westReturnX = 2732.5
const eastCapX = 9220
const first = (id: string): StoreyObjectId => `FIRST/${id}`
const wall = (id: string, from: XY, to: XY) => ({ id: first(id), from, to })
const box = (x: number, y: number, width: number, depth: number): Box => ({ x, y, width, depth })

export const northCorridorIds = {
  wall: first('north-corridor-wall'),
  westReturn: first('north-corridor-west-return'),
  eastCap: first('north-corridor-east-cap'),
  westShoulder: first('rear-split-west'),
  eastShoulder: first('rear-split-east'),
  rearDivider: first('bed4-east'),
  bedroom4: first('U-BED4'),
  principal: first('U-PRINCIPAL'),
  enSuite: first('U-ENSP'),
  hall: first('U-NORTH-HALL'),
  bedroom4Door: first('bed4-door'),
  principalDoor: first('principal-door'),
  enSuiteDoor: first('principal-ensuite-door'),
} as const

function required<T extends { id: string }>(objects: readonly T[], id: string): T {
  const element = objects.find(object => object.id === id)
  if (!element) throw new Error(`The Rev 02 input no longer contains ${id}`)
  return element
}

/** A finite layout comparison. Nominal partitions locate boundaries only. */
export function createNorthCorridorCandidate() {
  const base = readGeorgianDesignSnapshot()
  const floor = base.storeys.FIRST
  const { widthMm, depthMm, court } = base.envelope
  const lining = required(base.assemblies, base.assemblyRefs.envelope).depthMm
  const ids = northCorridorIds
  const westShoulder = required(floor.partitions, ids.westShoulder)
  const eastShoulder = required(floor.partitions, ids.eastShoulder)
  const divider = required(floor.partitions, ids.rearDivider)
  const southY = westShoulder.from[1]
  const divisionX = divider.from[0]
  if (eastShoulder.from[1] !== southY || divider.from[1] !== southY || divider.to[1] !== depthMm) {
    throw new Error('The Rev 02 rear shoulders and bedroom divider no longer share the source junction')
  }
  required(floor.rooms, first('U-WIC'))
  for (const id of ['wardrobe-east', 'wardrobe-north']) required(floor.partitions, first(id))
  required(floor.openings, first('wardrobe-door'))

  const retiredWalls = [ids.westShoulder, ids.eastShoulder, ids.rearDivider, first('wardrobe-east'), first('wardrobe-north')]
  const bedrooms = [ids.bedroom4, ids.principal, first('U-WIC')]
  const door = (id: StoreyObjectId, rough: readonly [number, number], hinge: 'low' | 'high'): First['openings'][number] => {
    const prior = required(floor.openings, id)
    if (prior.kind !== 'door') throw new Error(`Expected ${id} to retain its door identity`)
    return { ...prior, hostWallId: ids.wall, centreMm: (rough[0] + rough[1]) / 2,
      widthMm: rough[1] - rough[0], operation: { leaves: 1, swing: 'left', hinge } }
  }

  return admitDesignSnapshot({
    ...base,
    source: { kind: 'contrast-specimen', id: 'SPECIMEN-NORTH-CORRIDOR', state: 'candidate' },
    storeys: { ...base.storeys, FIRST: {
      ...floor,
      rooms: [
        ...floor.rooms.filter(room => !bedrooms.includes(room.id)),
        { ...required(floor.rooms, ids.bedroom4), boxes: [
          box(0, northWallY, divisionX, depthMm - northWallY),
          box(0, southY, westReturnX, northWallY - southY),
        ] },
        { ...required(floor.rooms, ids.principal), boxes: [
          box(divisionX, northWallY, widthMm - divisionX, depthMm - northWallY),
          box(eastCapX, southY, widthMm - eastCapX, northWallY - southY),
        ] },
        { id: ids.hall, label: 'North hall', boxes: [
          box(westReturnX, court.y + court.depth + lining, eastCapX - westReturnX,
            northWallY - (court.y + court.depth + lining)),
        ] },
      ],
      partitions: [
        ...floor.partitions.filter(partition => !retiredWalls.includes(partition.id)),
        { ...westShoulder, to: [westReturnX, southY] },
        { ...eastShoulder, from: [eastCapX, southY] },
        { ...divider, from: [divisionX, northWallY] },
        wall('north-corridor-west-return', [westReturnX, southY], [westReturnX, northWallY]),
        wall('north-corridor-east-cap', [eastCapX, southY], [eastCapX, northWallY]),
        wall('north-corridor-wall', [westReturnX, northWallY], [eastCapX, northWallY]),
      ],
      openings: [
        ...floor.openings.filter(opening => ![ids.bedroom4Door, ids.principalDoor, first('wardrobe-door')].includes(opening.id)),
        door(ids.bedroom4Door, [3225, 4275], 'high'),
        door(ids.principalDoor, [8085, 9135], 'low'),
      ],
    } },
  })
}

export const trialBeds = {
  [northCorridorIds.bedroom4]: box(650, 9300, 2000, 1500),
  [northCorridorIds.principal]: box(6075, 9375, 2000, 1600),
}
