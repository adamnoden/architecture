import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { eastGroundReceiving, type EastGroundReceivingReference } from '../../project/rwt/studies/east-ground-outfall.mjs'
import { readCurrentCourtIntake } from '../../project/rwt/studies/selected-water-event.mjs'
import { knownGroundInterfaces, type KnownGroundInterfaceInput } from './current-design/east-ground-observation.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { compileEngineeringDocument, readEngineeringDocument } from './current-design/engineering-document.js'
import { resolveCurrentDesign } from './current-design/resolve.js'
import { runEastGroundReceivingCase } from './current-design/east-ground-receiving.js'

const hadPath = 'project/had/studies/water-replan.json', receivingPath = 'project/rwt/studies/selected-receiving-interface.json'
const nativePath = 'project/rwt/studies/east-ground-outfall.mjs'
const read = (path: string) => readFileSync(new URL('../../' + path, import.meta.url))
const json = (path: string) => JSON.parse(read(path).toString('utf8'))
const source = (path: string) => { const b = read(path); return { path, gitBlob: createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex') } }

function fixture(): KnownGroundInterfaceInput {
  const had = json(hadPath) as { renewal: { maintenanceCatchDrain: KnownGroundInterfaceInput['catchDrain'] }; passage: { maintenanceTrackReceivingWaterMaximumTrial: number } }
  const r = json(receivingPath) as EastGroundReceivingReference & { east: {
    maximumWater: number; terminal: KnownGroundInterfaceInput['chute'];
    directedSpillBoundary: { nonSpillBoundaries: readonly { id: string; fromXY: readonly [number, number]; toXY: readonly [number, number] }[] }
  } }
  const intake = readCurrentCourtIntake(), flows = [intake.model.incoming.duty, intake.model.incoming.longBackup]
  const schedule = eastGroundReceiving(r, flows, r.east.blockedOutletSpill.farEndMaximumWater) as ReturnType<typeof eastGroundReceiving> & {
    start: number; high: readonly [number, number]; crest: number; bed: number; rim: number;
  }
  return { sources: { had: source(hadPath), receiving: source(receivingPath), nativeMethod: source(nativePath) },
    catchDrain: had.renewal.maintenanceCatchDrain, catchReceivingMaximumWaterZMm: had.passage.maintenanceTrackReceivingWaterMaximumTrial,
    chute: r.east.terminal,
    basin: { boundsXYWHMm: r.east.receiverBounds, bedZMm: schedule.bed, normalMaximumWaterZMm: r.east.maximumWater,
      declaredFaultWaterZMm: r.east.blockedOutletSpill.maximumFaultedReceiverWater,
      highCrest: { planeX: schedule.start, clearYMm: schedule.high, crestZMm: schedule.crest },
      nonSpillBoundaries: r.east.directedSpillBoundary.nonSpillBoundaries.map(b => ({ ...b, crestZMm: schedule.rim })) },
    nativeEvents: schedule.flows.map((f, i) => ({ id: 'source-event-' + i, flowLps: f.flowLps,
      normalWaterZMm: f.low[0].requiredHead, halfOrdinaryClearWaterZMm: f.low[1].requiredHead, blockedLowOutletWaterZMm: f.faultWater })),
  }
}

test('source-known ground interfaces expose conditional pool conflicts and reject the simultaneous uncut direct run', () => {
  const input = fixture(), result = knownGroundInterfaces(input)
  assert.equal(result.sectionYMm, input.catchDrain.outlet[1])
  assert.equal(result.outletPlanOverlap.insideMainBasinPlan, true)
  assert.equal(result.outletPlanOverlap.actualConnection, 'unknown')
  assert.equal(result.catchReceivingRequirement.receiverFootprintXYWHMm, null)
  assert.equal(result.catchReceivingRequirement.partition, null)
  assert.equal(result.actualFirstHarm, null)
  assert.equal(result.localWaterLevelZMm, null)
  assert.ok(result.interfaces.every(i => i.role === 'hydraulic-interface' && i.toleranceMm === null))
  const declared = result.ifSharedPool.comparisons.find(c => c.id === 'RWT-EAST-DECLARED-FAULT-BOUND')!
  assert.equal(declared.nominalMarginMm, -50)
  assert.equal(declared.status, 'rejected-if-shared-pool')
  assert.equal(declared.retainedPoolEstablished, false)
  const blocked = result.ifSharedPool.comparisons.filter(c => c.id.endsWith('-BLOCKED-LOW-OUTLET'))
  assert.ok(Math.abs(blocked[0]!.nominalMarginMm + 37.714) < 0.001)
  assert.ok(Math.abs(blocked[1]!.nominalMarginMm + 42.591) < 0.001)
  assert.equal(result.pipeChuteConflict.status, 'rejected-uncut-direct-run')
  assert.deepEqual(result.pipeChuteConflict.wallIntervals.map(i => i.wall), ['upper', 'lower'])
  const crown = result.pipeChuteConflict.contacts.find(c => c.kind === 'outer-crown')!, bottom = result.pipeChuteConflict.contacts.find(c => c.kind === 'outer-bottom')!
  assert.ok(Math.abs(crown.pointXYZMm[0] - 12582.72) < 1e-6)
  assert.ok(Math.abs(bottom.pointXYZMm[0] - 12700.586666666667) < 1e-6)
  assert.ok(result.pipeChuteConflict.wallIntervals[0]!.toXYZMm[0] < result.pipeChuteConflict.wallIntervals[1]!.fromXYZMm[0], 'The hollow bore must remain distinct from actual wall intersections')
  const west = result.rimCrossings.find(c => c.boundaryId === 'west')!
  assert.ok(Math.abs(west.pointXYZMm[2] + 1159.6153846153845) < 1e-9)
  assert.ok(Math.abs(west.nominalSupportReserveMm! - 2.3846153846155) < 1e-9)
  assert.equal(west.supportPresenceAtCrossing, 'unknown')
  assert.equal(west.continuousRetentionEstablished, false)
  const higher = knownGroundInterfaces({ ...input, basin: { ...input.basin,
    nonSpillBoundaries: input.basin.nonSpillBoundaries.map(b => ({ ...b, crestZMm: -1150 })) } })
  assert.equal(higher.rimCrossings.find(c => c.boundaryId === 'west')!.status, 'potential-rim-pipe-reservation-conflict')
  assert.ok(Math.abs(higher.rimCrossings.find(c => c.boundaryId === 'west')!.nominalSupportReserveMm! + 22.6153846153845) < 1e-9)
  const outside = structuredClone(input)
  Object.assign(outside.catchDrain, { inlet: [10250, 5000, -1125], outlet: [13500, 5000, -1175] })
  assert.throws(() => knownGroundInterfaces(outside), /coincident catch inlet, outlet and chute centre Y/)
  assert.throws(() => knownGroundInterfaces({ ...input, catchDrain: undefined } as unknown as KnownGroundInterfaceInput), /complete bound catch-drain geometry/)
})

test('ordinary saved receiving stages recompute known-interface ordering and retain source and arrangement holds', async () => {
  const design = readGeorgianDesignSnapshot(), compile = prepareCurrentDesignCompile(design), document = await readEngineeringDocument(design)
  const request = await compile.readEastGroundReceivingCase()
  const results = []
  for (const name of ['existing', 'higher-rims', 'low-rims']) {
    const authored = json('project/rwt/studies/failure-replay/' + name + '.json') as { stages: { eastGroundReceiving: Record<string, unknown> } }
    const replay = { ...document, stages: { eastGroundReceiving: authored.stages.eastGroundReceiving } }
    const bundle = await compileEngineeringDocument(replay), result = bundle.engineering.eastGroundReceiving!
    results.push(result)
    assert.equal(result.knownGroundInterfaces.actualFirstHarm, null)
    assert.equal(result.knownGroundInterfaces.localWaterLevelZMm, null)
    assert.equal(result.knownGroundInterfaces.outletPlanOverlap.actualConnection, 'unknown')
    assert.equal(result.receivingAssemblyComparisonStatus, 'rejected-simultaneous-uncut-chute-and-direct-catch-run')
    assert.equal(result.wholeRouteAdmission, 'withheld')
    const scene = result.knownGroundInterfaceDrawing, ids = scene.primitives.map(p => p.id)
    assert.equal(new Set(ids).size, ids.length)
    if (name === 'higher-rims') {
      const cli = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
        { input: JSON.stringify(replay), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
      assert.equal(cli.status, 0, cli.stderr)
      assert.deepEqual(JSON.parse(cli.stdout).engineering.eastGroundReceiving.knownGroundInterfaces, JSON.parse(JSON.stringify(result.knownGroundInterfaces)))
    }
  }
  const [a, b, c] = results
  const order = (r: typeof a) => r!.knownGroundInterfaces.escalation.orderedGroups.map(g => g.interfaceIds)
  const groupAt = (r: typeof a, z: number) => r!.knownGroundInterfaces.escalation.orderedGroups.find(g => g.zMm === z)!
  assert.ok(groupAt(a, -1175).interfaceIds.includes('HAD-MAINTENANCE-CATCH-OUTLET'))
  assert.ok(groupAt(a, -1175).interfaceIds.includes('RWT-EAST-NON-SPILL-west'))
  assert.notDeepEqual(order(a), order(b))
  assert.notDeepEqual(order(b), order(c))
  assert.equal(c!.knownGroundInterfaces.escalation.orderedGroups[0]!.zMm, -1300)
  assert.equal(c!.knownGroundInterfaces.ifSharedPool.comparisons.find(r => r.id === 'RWT-EAST-DECLARED-FAULT-BOUND')!.retentionStatus,
    'at-or-above-compared-rim-no-retained-pool-inferred')
  assert.deepEqual(a!.knownGroundInterfaces.catchDrain, b!.knownGroundInterfaces.catchDrain)
  assert.deepEqual(a!.knownGroundInterfaces.pipeChuteConflict, c!.knownGroundInterfaces.pipeChuteConflict)
  assert.notEqual(a!.source.caseDigest, b!.source.caseDigest)
  const resolved = resolveCurrentDesign(design)
  for (const stale of [false, true]) {
    const disciplineBindings = resolved.disciplineBindings.map(binding => {
      if (binding.id !== 'rwt-conditional-receiving') return binding
      const identities = { ...binding.identities }
      if (stale) identities[hadPath] = 'stale-source'
      else delete identities[hadPath]
      return { ...binding, identities }
    })
    assert.throws(() => runEastGroundReceivingCase({ ...resolved, disciplineBindings }, request.receiving), /Known ground catch input differs/)
  }
})
