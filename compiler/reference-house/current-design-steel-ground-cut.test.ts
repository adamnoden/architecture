import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { compileEngineeringDocument, readSteelPrecastDocument } from './current-design/engineering-document.js'
import { resolveCurrentDesign } from './current-design/resolve.js'
import { runSteelPrecastCase } from './current-design/structural-steel-precast.js'
import { runSteelGroundCut } from './current-design/structural-steel-ground-cut.js'

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(b)), `${a} != ${b}`)
const settings = { schema: 'str-steel-ground-cut-settings/1', gridLaw: { mode: 'authored-linear-comparison',
  elasticModulusMPa: 30000, poissonRatio: .2, flexuralFactor: .5, torsionFactor: .5, shearAreaFactor: .8 } } as const

test('live loggia gravity reaches the actual52 source heads with independently summed force and both global first moments', async () => {
  const design = readGeorgianDesignSnapshot(), c = prepareCurrentDesignCompile(design), q = await c.readSteelPrecastCase()
  const base = await c.steelPrecastCase(q.comparison)
  assert.equal(base.groundCut, null)
  const run = (groundCut: unknown, changes: object = {}) => c.steelPrecastCase({ ...q.comparison,
    settings: { ...q.comparison.settings, ...changes, groundCut } })
  const actual = await run(settings), g = actual.groundCut!
  assert.equal(g.status, 'imposed-loggia-cut-comparison'); assert.equal(g.headCount, 52)
  assert.equal(g.headBoundary, 'ideal-bilateral-pinned-translations-at52-heads')
  assert.equal(g.routes.length, 37); assert.equal(g.physicalMemberCount, 95)
  assert.equal(g.physicalLowerWallTransferQualified, false); assert.equal(g.completeHouseProof, false)
  assert.deepEqual(actual.precastFloor, base.precastFloor); assert.deepEqual(actual.beams, base.beams)
  const actions = actual.portalBearings.wallBoundary.flatMap(w => w.actions)
  for (const family of ['permanentKn', 'variableKn'] as const) {
    const f = g.families[family]
    assert.ok(f.headContact.minimumVerticalSupportKn < 0)
    assert.ok(f.headContact.upliftRequiredHeadIds.length > 0)
    assert.equal(f.headContact.translationsConstrainedBilaterally, true)
    close(f.appliedDownKn, actions.reduce((n, a) => n + a[family], 0))
    const applied = actions.reduce((n, a) => [n[0] - a[family], n[1] - a[family] * a.atXYMm[1] / 1000,
      n[2] + a[family] * a.atXYMm[0] / 1000], [0, 0, 0])
    const received = f.heads.reduce((n, h) => { const [fx, fy, fz, mx, my] = h.supportWrenchKnKnm, [x, y, z] = h.xyzMm
      return [n[0] + fz, n[1] + mx + (y * fz - z * fy) / 1000, n[2] + my + (z * fx - x * fz) / 1000] }, [0, 0, 0])
    received.forEach((v, i) => close(v + applied[i], 0))
    assert.equal(new Set(f.heads.map(h => h.id)).size, 52)
  }
  const double = await run({ ...settings, gridLaw: { ...settings.gridLaw, elasticModulusMPa: 60000 } })
  const torsion = await run({ ...settings, gridLaw: { ...settings.gridLaw, torsionFactor: .25 } })
  assert.deepEqual(double.beams, actual.beams); assert.deepEqual(torsion.precastFloor, actual.precastFloor)
  for (const family of ['permanentKn', 'variableKn'] as const) {
    const b = g.families[family], e = double.groundCut!.families[family], t = torsion.groundCut!.families[family]
    b.heads.forEach((h, i) => h.supportWrenchKnKnm.forEach((v, j) => close(v, e.heads[i].supportWrenchKnKnm[j])))
    for (const [id, row] of Object.entries(b.displacementsMmRad)) row.forEach((v, i) => close(v, 2 * e.displacementsMmRad[id][i]))
    assert.ok(b.heads.some((h, i) => h.supportWrenchKnKnm.some((v, j) => Math.abs(v - t.heads[i].supportWrenchKnKnm[j]) > 1e-4)))
  }
  const load = await run(settings, { imposedLoadKnM2: 3 })
  assert.ok(load.groundCut!.families.variableKn.appliedDownKn > g.families.variableKn.appliedDownKn)
  assert.notEqual(load.groundCut!.liveCaseDigest, g.liveCaseDigest)
  assert.deepEqual(torsion.stair, actual.stair)
  const module = await run(settings, { layout: { ...q.comparison.settings.layout, moduleWidthMm: 900 } })
  assert.notEqual(module.groundCut!.routes.length, g.routes.length)
  assert.notEqual(module.groundCut!.liveCaseDigest, g.liveCaseDigest)
  const document = readSteelPrecastDocument(design)
  document.stages.steelPrecast = { ...document.stages.steelPrecast, groundCut: settings }
  const saved = JSON.parse(JSON.stringify(document)), bundle = await compileEngineeringDocument(saved)
  const cli = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: JSON.stringify(saved), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }))
  assert.deepEqual(cli, JSON.parse(JSON.stringify(bundle)))
  assert.deepEqual(cli.engineering.steelPrecast.groundCut, JSON.parse(JSON.stringify(g)))
  const outside = { ...actual, portalBearings: { ...actual.portalBearings, wallBoundary: actual.portalBearings.wallBoundary.map((w, i) => ({ ...w,
    actions: w.actions.map((a, j) => i === 0 && j === 0 ? { ...a, atXYMm: [1e6, 1e6] as const } : a) })) } }
  assert.throws(() => runSteelGroundCut(outside), /outside actual finite grid-beam receivers/)
  await assert.rejects(run({ ...settings, gridLaw: { ...settings.gridLaw, torsionFactor: 0 } }), /Unsupported/)
  assert.throws(() => runSteelPrecastCase(resolveCurrentDesign(design), { ...q.comparison, settings: { ...q.comparison.settings, groundCut: settings } },
    p => p.endsWith('steel_precast_ground_cut.py') ? Buffer.from('changed') : readFileSync(new URL('../../' + p, import.meta.url))), /Stale steel\/precast source/)
  const missing = execFileSync('python3', ['-B', '-c', "import sys,json;from pathlib import Path;sys.path.insert(0,'project/str/studies');from steel_precast_ground_cut import compute_ground_cut;v=json.load(sys.stdin);g=json.load(open('project/str/studies/current-house-grid.json'));g['heads'].pop();\ntry:compute_ground_cut(g,v['settings'],v['actions'])\nexcept ValueError as e:print(e)"],
    { input: JSON.stringify({ settings, actions: g.actions }), encoding: 'utf8', cwd: fileURLToPath(new URL('../../', import.meta.url)) })
  assert.match(missing, /52 distinct source heads/)
})
