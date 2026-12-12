import { regionOverlapArea, regionUnionArea } from '../../plan-slice/region-area.js'
import { toSquareMetres } from '../../units.js'
import { admitDesignSnapshot, type DesignSnapshot } from '../current-design/snapshot.js'

export const studyRoomId = 'GROUND/G-STUDY'
export const cloakRoomId = 'GROUND/G-CLOAK'
export type RoomUse = 'study' | 'dry-reading-room'

/** One candidate use against the native plan and evidence revision. No drawing or fit-out inputs. */
export interface RoomUseIntent {
  readonly schema: 'current-room-use/1'
  readonly roomId: typeof studyRoomId
  readonly sourceRevision: string
  readonly use: RoomUse
}

export function admitRoomUseIntent(input: unknown, sourceRevision: string): RoomUseIntent {
  const keys = ['schema', 'roomId', 'sourceRevision', 'use']
  if (!input || typeof input !== 'object' || Object.getPrototypeOf(input) !== Object.prototype
    || Object.keys(input).length !== keys.length || !keys.every(key => Object.hasOwn(input, key))) {
    throw new TypeError('Expected exactly one room-use intent without additional fields')
  }
  const { schema, roomId, sourceRevision: supplied, use } = input as Record<string, unknown>
  if (schema !== 'current-room-use/1') throw new TypeError('Unknown room-use schema')
  if (roomId !== studyRoomId) throw new TypeError(`Only ${studyRoomId} accepts a room-use change`)
  if (typeof sourceRevision !== 'string' || !/^[a-f0-9]{64}$/.test(sourceRevision) || supplied !== sourceRevision) {
    throw new TypeError('Room-use source revision is stale or invalid')
  }
  if (use !== 'study' && use !== 'dry-reading-room') throw new TypeError('Only Study or dry reading room is supported')
  return { schema, roomId, sourceRevision, use }
}

export function roomUseIntent(sourceRevision: string, use: RoomUse): RoomUseIntent {
  return admitRoomUseIntent({ schema: 'current-room-use/1', roomId: studyRoomId, sourceRevision, use }, sourceRevision)
}

/** Called on the verified native plan before fingerprinting the comparison.
 * Areas measure plan reservations, never usable floor. */
export function roomUseReservations(design: DesignSnapshot) {
  const snapshot = admitDesignSnapshot(design)
  if (snapshot.source.kind !== 'georgian-layout-revision') throw new TypeError('Room use requires the accepted Georgian plan')
  function reservation<Id extends typeof studyRoomId | typeof cloakRoomId>(id: Id) {
    const room = snapshot.storeys.GROUND.rooms.find(item => item.id === id)
    if (!room) throw new TypeError(`Missing room reservation ${id}`)
    const footprint = room.boxes.map(({ x, y, width, depth }) => ({ kind: 'box2d' as const, x, y, width, height: depth }))
    return {
      footprint,
      row: { id, label: room.label, boxes: room.boxes, nominalAreaM2: toSquareMetres(regionUnionArea(footprint)) },
    }
  }
  const study = reservation(studyRoomId)
  const cloak = reservation(cloakRoomId)
  if (regionOverlapArea(study.footprint, cloak.footprint) !== 0) throw new TypeError('Study and Cloak reservations overlap')
  return { study: study.row, cloak: cloak.row }
}

interface RoomUseBasis {
  readonly sourceRevision: string
  readonly reservations: ReturnType<typeof roomUseReservations>
}

/** Only the native comparison supplies the basis. A draft contributes the intent alone. */
export function compileRoomUseSchedule(basis: RoomUseBasis, input: unknown) {
  const intent = admitRoomUseIntent(input, basis.sourceRevision)
  const { study, cloak } = structuredClone(basis.reservations)
  return {
    intent,
    study: { ...study, use: intent.use, label: intent.use === 'study' ? study.label : 'Reading room' },
    cloak,
  }
}
