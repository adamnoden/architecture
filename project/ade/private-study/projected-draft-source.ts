import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readMixedDraftSource } from './mixed-draft-source.js'

/** Selected compatibility pins, not the native Plant case's complete binding. */
export function readProjectedDraftSource() {
  const { design, sourcePins } = readMixedDraftSource()
  const root = new URL('../../../',import.meta.url)
  const files = [
    'project/ade/private-study/projected-draft-source.ts',
    'project/ade/private-study/projected-draft-editor.ts',
    'project/ade/private-study/projected-draft.html',
    'project/ade/private-study/vite.projected-draft.config.ts',
    'project/ade/private-study/projected-draft-virtual.d.ts',
    'project/ade/private-study/persistent-joined-wall.css',
    'project/ade/private-study/plant-projection-contract.ts',
    'project/ade/private-study/plant-projection-native.ts',
    'project/ade/private-study/projected-plant-bridge.ts',
    'project/ade/private-study/projected-plant-client.ts',
    'compiler/reference-house/current-design/compile.ts',
    'compiler/reference-house/current-design/resolve.ts',
    'compiler/reference-house/current-design/occupied-services.ts',
    'scripts/compile-current-design.ts',
  ]
  const hash = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex')
  const pins = { ...sourcePins, ...Object.fromEntries(files.map(path=>[path,hash(readFileSync(new URL(path,root)))])) }
  return { design, sourcePins:pins, sourceRevision:hash(JSON.stringify({schema:'ade-projected-plant-source/1',design,sourcePins:pins})) }
}
