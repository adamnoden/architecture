import { applyDesignEdit, applyJoinedWallDesignEdit, beginDesignEdit, editBase, type EditConsumer, type JoinedWallOperation } from '../../../compiler/reference-house/current-design/edit.js'
import type { DesignSnapshot } from '../../../compiler/reference-house/current-design/snapshot.js'

// These declared dependencies mirror the registered private transaction witness.
// They describe candidate view refresh and evidence invalidation, not discipline approval.
const consumers = [
  { id: 'joined-plan', kind: 'view', dependsOn: [{ objectId: 'GROUND/cloak-south', field: 'from' }, { objectId: 'GROUND/cloak-south', field: 'to' }, { objectId: 'GROUND/cloak-west', field: 'from' }, { objectId: 'GROUND/study-east', field: 'to' }, { objectId: 'GROUND/cloak-east', field: 'from' }, { objectId: 'GROUND/G-STUDY', field: 'boxes' }, { objectId: 'GROUND/G-CLOAK', field: 'boxes' }] },
  { id: 'cloak-opening-host-view', kind: 'view', dependsOn: [{ objectId: 'GROUND/cloak-east', field: 'from' }, { objectId: 'GROUND/cloak-east', field: 'to' }, { objectId: 'GROUND/cloak-door', field: 'centreMm' }, { objectId: 'GROUND/cloak-door', field: 'widthMm' }] },
  { id: 'study-fitted', kind: 'evidence', dependsOn: [{ objectId: 'GROUND/G-STUDY', field: 'boxes' }, { objectId: 'GROUND/study-east', field: 'to' }, { objectId: 'GROUND/cloak-west', field: 'from' }] },
  { id: 'cloak-installation-evidence', kind: 'evidence', dependsOn: [{ objectId: 'GROUND/G-CLOAK', field: 'boxes' }, { objectId: 'GROUND/cloak-west', field: 'from' }, { objectId: 'GROUND/cloak-east', field: 'from' }] },
  { id: 'unrelated-upper', kind: 'view', dependsOn: [{ objectId: 'FIRST/U-BED2', field: 'boxes' }] },
] satisfies readonly EditConsumer[]

/** Read-only replay of the existing private nominal geometry contract.
 * The Study UI can edit use alone. This separate candidate cannot be kept, imported or submitted from the browser. */
export function replayJoinedWallSpecimen(design: DesignSnapshot) {
  const before = beginDesignEdit(design, 'ade-joined-wall-read-only', 'SPECIMEN-ADE-JOINED-WALL-READONLY')
  const wall = before.design.storeys.GROUND.partitions.find(item => item.id === 'GROUND/cloak-south')
  if (!wall) throw new Error('Missing joined-wall reference')
  const operation: JoinedWallOperation = {
    kind: 'move-joined-wall', level: 'GROUND', wallId: wall.id, coordinateMm: wall.from[1] + 100,
    incidentWallIds: ['GROUND/cloak-west', 'GROUND/study-east', 'GROUND/cloak-east'],
    adjacentRoomIds: ['GROUND/G-STUDY', 'GROUND/G-CLOAK'],
    basisDesignJson: JSON.stringify(before.design),
  }
  const request = { schema: 'current-design-edit/1', units: 'mm', base: editBase(before), operations: [operation] }
  const ordinary = applyDesignEdit(before, request, consumers)
  const joined = applyJoinedWallDesignEdit(before, request, consumers)
  if (ordinary.status !== 'rejected' || joined.status !== 'applied' || joined.state.undo.length !== 1) {
    throw new Error('The registered private joined-wall reference no longer replays as expected')
  }
  const opening = before.design.storeys.GROUND.openings.find(item => item.id === 'GROUND/cloak-door')
  if (!opening) throw new Error('Missing joined-wall aperture control')
  const adverse = applyJoinedWallDesignEdit(before, { ...request, operations: [{ ...operation, coordinateMm: opening.centreMm - opening.widthMm / 2 }] }, consumers)
  if (adverse.status !== 'rejected') throw new Error('The hosted-opening adverse control was not rejected')
  const { basisDesignJson: _basisDesignJson, ...operationSummary } = operation
  return { before, joined, operationSummary, ordinaryRejection: ordinary.diagnostic, adverseRejection: adverse.diagnostic }
}
