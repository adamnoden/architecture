import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { createLayoutFamilyScene } from './georgian/layout-family.js'
import { createCandidatePlanScene } from './current-design/candidate-plan.js'
import { compileCurrentDesignBundle, prepareCurrentDesignCompile } from './current-design/compile.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'

const accepted = readGeorgianDesignSnapshot()
const draft = { ...accepted, source: { kind: 'contrast-specimen', id: 'SPECIMEN-DOOR-PROJECTION', state: 'candidate' } as const }
const movedDoor = { ...draft, storeys: { ...draft.storeys, GROUND: { ...draft.storeys.GROUND,
  openings: draft.storeys.GROUND.openings.map(opening => opening.id === 'GROUND/study-door'
    ? { ...opening, centreMm: opening.centreMm - 150 } : opening),
} } }
const contrast = { ...draft,
  source: { kind: 'contrast-specimen', id: 'SPECIMEN-RECTANGULAR-PROJECTION', state: 'candidate' } as const,
  envelope: { widthMm: 8600, depthMm: 10200, court: { x: 2200, y: 4400, width: 2800, depth: 2350 } },
  storeys: {
    GROUND: { elevationMm: 0, rooms: [],
      partitions: [{ id: 'GROUND/workroom-east' as const, from: [2600, 0] as const, to: [2600, 3000] as const }],
      openings: [{ id: 'GROUND/workroom-door' as const, kind: 'door' as const,
        hostWallId: 'GROUND/workroom-east' as const, centreMm: 1800, widthMm: 825,
        operation: { leaves: 1, swing: 'right', hinge: 'high' } as const }] },
    FIRST: { elevationMm: 2980, rooms: [], partitions: [], openings: [] },
  },
}

test('the ordinary plan path preserves its default and projects accepted rich plans at both physical scales', () => {
  const compile = prepareCurrentDesignCompile(accepted)
  assert.deepEqual(compile.plans(), compile.plans({ scaleDenominator: 100 }))
  for (const scaleDenominator of [100, 50] as const) {
    const result = compile.plans({ scaleDenominator })
    assert.equal(result.status, 'NOMINAL_PLAN_ONLY')
    assert.equal(result.method.scaleDenominator, scaleDenominator)
    assert.deepEqual(result.source, compile.source)
    for (const level of ['GROUND', 'FIRST'] as const) {
      assert.deepEqual(result.plans[level], createLayoutFamilyScene(level, scaleDenominator))
      assert.ok(result.plans[level].primitives.some(p => p.id.startsWith('REVISION-STAIR-')))
      assert.ok(result.plans[level].primitives.some(p => p.kind === 'text' && p.role === 'label'))
    }
  }
})

test('a door edit reprojects supplied candidate geometry, leaves FIRST unchanged and withdraws discipline applicability', async () => {
  const before = prepareCurrentDesignCompile(draft)
  const after = prepareCurrentDesignCompile(movedDoor)
  for (const scaleDenominator of [100, 50] as const) {
    const a = before.plans({ scaleDenominator }), b = after.plans({ scaleDenominator })
    assert.equal(b.status, 'CANDIDATE_NOMINAL_PLAN_ONLY')
    assert.equal(b.method.scaleDenominator, scaleDenominator)
    assert.notEqual(b.source.planDigest, a.source.planDigest)
    assert.deepEqual(b.disciplineBindings, [])
    assert.deepEqual(b.plans.FIRST, a.plans.FIRST)
    const leaf = (result: typeof a) => {
      const p = result.plans.GROUND.primitives.find(p => p.id === 'study-door-leaf-1')
      assert.ok(p?.kind === 'line')
      return p
    }
    assert.ok(Math.abs(leaf(b).a.x - leaf(a).a.x + 150 / scaleDenominator) < 1e-8)
    assert.equal(leaf(b).a.y, leaf(a).a.y)
    for (const scene of Object.values(b.plans)) {
      assert.ok(scene.primitives.every(p => p.kind !== 'text' && !p.id.startsWith('REVISION-STAIR-')))
      assert.equal(scene.sourceId, movedDoor.source.id)
    }
    assert.equal(b.diagnostics[0].code, 'CANDIDATE_INTERPRETATION_LIMITS')
  }
  const bundle = await compileCurrentDesignBundle(movedDoor)
  assert.equal(bundle.occupiedServices.status, 'unavailable')
  assert.equal(bundle.selectedWaterEvent.status, 'unavailable')
})

test('a rectangular contrast remains independent and measures the supplied door at 1:50 and 1:100', () => {
  const compile = prepareCurrentDesignCompile(contrast)
  for (const scaleDenominator of [100, 50] as const) {
    const result = compile.plans({ scaleDenominator })
    assert.equal(result.status, 'CANDIDATE_NOMINAL_PLAN_ONLY')
    assert.deepEqual(result.nominalDimensions, contrast.envelope)
    assert.equal(result.plans.GROUND.scaleDenominator, scaleDenominator)
    const leaf = result.plans.GROUND.primitives.find(p => p.id === 'workroom-door-leaf-1')
    assert.ok(leaf?.kind === 'line')
    assert.ok(Math.abs(Math.hypot(leaf.b.x - leaf.a.x, leaf.b.y - leaf.a.y) - 825 / scaleDenominator) < 1e-8)
    assert.ok(Math.abs(result.plans.GROUND.heightMm - result.plans.GROUND.widthMm - 1600 / scaleDenominator) < 1e-8)
  }
})

test('unsupported physical scales and malformed door hosts fail explicitly before a scene is published', () => {
  const compile = prepareCurrentDesignCompile(accepted)
  for (const scaleDenominator of [75, 0, NaN, Infinity, '50', null]) {
    assert.throws(() => compile.plans({ scaleDenominator: scaleDenominator as 50 }), /Plan scale must be 1:100 or 1:50/)
  }
  assert.throws(() => createCandidatePlanScene(contrast, 'GROUND', 75 as 50), /Plan scale must/)
  const bad = { ...contrast, storeys: { ...contrast.storeys, GROUND: { ...contrast.storeys.GROUND,
    openings: [{ ...contrast.storeys.GROUND.openings[0], hostWallId: 'GROUND/missing-door-host' }],
  } } }
  assert.throws(() => prepareCurrentDesignCompile(bad), /unknown wall GROUND\/missing-door-host/)
  assert.throws(() => prepareCurrentDesignCompile({ ...movedDoor, source: accepted.source }), /differs from the current Georgian layout inputs/)
})

test('the default CLI replays three independent versioned inputs through the ordinary plan path', () => {
  for (const input of [accepted, movedDoor, contrast]) {
    const command = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '-'], {
      input: JSON.stringify(input), encoding: 'utf8',
    })
    assert.equal(command.status, 0, command.stderr)
    assert.equal(command.stdout, JSON.stringify(prepareCurrentDesignCompile(input).plans()) + '\n')
  }
})
