import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'

/** Exact private candidate input; no accepted technical receipt is embedded. */
export function readPersistentJoinedWallSource() {
  const design = readGeorgianDesignSnapshot()
  const root = new URL('../../../', import.meta.url)
  const files = [
    'compiler/reference-house/current-design/georgian-source.ts',
    'compiler/reference-house/georgian/layout-revision.ts',
    'compiler/reference-house/georgian/plan.ts',
    'compiler/reference-house/current-design/snapshot.ts',
    'compiler/reference-house/current-design/edit.ts',
    'compiler/reference-house/current-design/candidate-plan.ts',
    'compiler/reference-house/current-design/nominal-geometry.ts',
    'compiler/reference-house/current-design/revision-analysis.ts',
    'project/ade/private-study/persistent-joined-wall-contract.ts',
  ]
  const hash = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex')
  const sourcePins = Object.fromEntries(files.map(path => [path, hash(readFileSync(new URL(path, root)))]))
  const sourceRevision = hash(JSON.stringify({ schema: 'ade-proposed-joined-source/1', design, sourcePins }))
  return { design, sourceRevision, sourcePins }
}
