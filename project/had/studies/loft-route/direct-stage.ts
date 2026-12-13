import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readGeorgianDesignSnapshot } from '../../../../compiler/reference-house/current-design/georgian-source.js'
import { compileStairRoute, readStairRouteCase } from '../../../../compiler/reference-house/current-design/stair-route.js'
import { authorLoftRouteComparisons } from './source.js'

// This exercise checks only the archived nominal source and stair stage. The
// ordinary --bundle path still verifies the wider engineering source account.
const repository = new URL('../../../../', import.meta.url)
const sourceBlobs = {
  'compiler/reference-house/georgian/layout-revision.ts': 'af955c7da2e2469fd24598f98db6fc942a119ed3',
  'compiler/reference-house/georgian/section-source.ts': '1617867dc3441206c116ddf877dcfd5ba89fb5a4',
  'project/ccr/studies/source-coverage.json': 'ffe5d94d9ed983b45d7c2da7ffb3d4ef2e7ee8a9',
}
for (const [path, expected] of Object.entries(sourceBlobs)) {
  const bytes = readFileSync(new URL(path, repository))
  const actual = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
  assert.equal(actual, expected, `Archived source changed: ${path}`)
}
const design = readGeorgianDesignSnapshot()
const source = {
  design,
  disciplineBindings: [{ id: 'had-selected-water', identities: {
    'compiler/reference-house/georgian/layout-revision.ts': sourceBlobs['compiler/reference-house/georgian/layout-revision.ts'],
  } }],
}
const native = { design, stages: { stairRoute: { case: await readStairRouteCase(source) } } }
if (process.argv[2] === '--fixture') {
  process.stdout.write(JSON.stringify(native) + '\n')
} else {
  assert.equal(process.argv.length, 2, 'Use --fixture to emit the archived nominal stair input')
  const cases = authorLoftRouteComparisons(native)
  const lower = compileStairRoute(cases.north200.stages.stairRoute.case)
  const keys = ['finishedSectionMissing', 'finishedEastTrim', 'finishedDeepRoofAdverse', 'finishedEastTrimAdverse'] as const
  const results = keys.map(key => {
    const result = compileStairRoute(cases[key].stages.stairRoute.case)
    assert.deepEqual(result.headroom, lower.headroom)
    assert.deepEqual(result.plan.aperture, lower.plan.aperture)
    const proof = result.loftOption!.continuity!.finishedWalking
    return { key, revisionDigest: result.revisionDigest, fullRoute: result.loft.fullRoute,
      state: proof.state, minimum: proof.minimum, reason: proof.reason }
  })
  assert.deepEqual(results.map(result => result.state), ['unavailable', 'trial-clear', 'trial-conflict', 'trial-conflict'])
  assert.equal(results[0].minimum, null)
  assert.equal(results[1].fullRoute, 'held-no-bound-installed-section')
  assert.equal(results[2].minimum!.clearanceMm, results[1].minimum!.clearanceMm - 350)
  assert.equal(results[3].minimum!.clearanceMm, -182)
  process.stdout.write(JSON.stringify({ scope: 'Archived nominal source and direct native stair stage', sourceBlobs,
    lowerControlMinimumMm: lower.headroom.minimumMm, results }, null, 2) + '\n')
}
