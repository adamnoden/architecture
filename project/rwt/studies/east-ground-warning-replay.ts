import { readFileSync } from 'node:fs'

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
} as const

const [name, ...extra] = process.argv.slice(2)
if (!name || extra.length || !Object.hasOwn(cases, name)) {
  throw new Error('Select one study case: ' + Object.keys(cases).join(', '))
}

const document = JSON.parse(readFileSync(new URL('./failure-replay/existing.json', import.meta.url), 'utf8'))
const receiving = document.stages.eastGroundReceiving
if (!receiving) throw new Error('Current design did not provide an east ground receiving stage')

const replay = { ...document, stages: { eastGroundReceiving: {
  ...receiving, warning: cases[name as keyof typeof cases],
} } }
process.stdout.write(JSON.stringify(replay, null, 2) + '\n')
