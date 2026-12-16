import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { readSteelPrecastDocument } from '../../../compiler/reference-house/current-design/engineering-document.js'
import { readEastGroundWarningSource } from '../../../compiler/reference-house/current-design/east-ground-receiving.js'
import { resolveCurrentDesign } from '../../../compiler/reference-house/current-design/resolve.js'

const flush = {
  configuration: 'flush-independent-break', chamberWaterZMm: -1663, downstreamWaterZMm: -1800,
} as const

const cases = {
  baseline: { configuration: 'retained', chamberWaterZMm: null, downstreamWaterZMm: null },
  archived: { configuration: 'archived-raised-break', chamberWaterZMm: -1640, downstreamWaterZMm: -1800 },
  flush,
  'raised-stage': { ...flush, chamberWaterZMm: -1632 },
  'low-stage': { ...flush, chamberWaterZMm: -1694 },
  submerged: { ...flush, downstreamWaterZMm: -1760 },
  'high-blocked': { ...flush, downstreamFailure: 'high-blocked' },
  'low-blocked': { ...flush, downstreamFailure: 'low-blocked' },
  'shared-obstruction': { ...flush, downstreamFailure: 'shared-obstruction' },
  'shared-flood': { ...flush, downstreamWaterZMm: -1739, downstreamFailure: 'shared-obstruction' },
} as const

const [name, ...extra] = process.argv.slice(2)
if (!name || extra.length || !Object.hasOwn(cases, name)) {
  throw new Error('Select one study case: ' + Object.keys(cases).join(', '))
}

// This command creates an explicitly fresh comparison. Historical saved cases
// retain their original bindings and must not be silently rebadged as current.
const document = readSteelPrecastDocument(readGeorgianDesignSnapshot())
const { receiving } = await prepareCurrentDesignCompile(document.design).readEastGroundReceivingCase()

const { sourceDigest } = readEastGroundWarningSource(resolveCurrentDesign(document.design))
const replay = { ...document, stages: { eastGroundReceiving: {
  farEndWaterLevelMm: receiving.farEndWaterLevelMm,
  containment: { ...receiving.containment, warning: { ...cases[name as keyof typeof cases], sourceDigest } },
} } }
process.stdout.write(JSON.stringify(replay, null, 2) + '\n')
