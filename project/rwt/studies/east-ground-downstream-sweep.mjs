/** Read-only, source-loaded rejection evidence. No positive downstream admission. */
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'

const args = process.argv.slice(2)
const option = name => {
  const index = args.indexOf(name)
  if (index < 0 || !args[index + 1]) throw Error(`Required ${name}`)
  return args[index + 1]
}
const root = resolve(option('--repo'))
const downstreamPath = resolve(option('--downstream'))
const chamberStageZMm = Number(option('--chamber'))
assert(Number.isFinite(chamberStageZMm))
const sourcePaths = [
  'project/rwt/studies/east-ground-warning.json',
  'project/had/studies/court-intake-selection.json',
  'project/rwt/studies/east-ground-warning-hydraulics.mjs',
  'project/rwt/studies/east-ground-outfall.mjs',
]
const sourceBytes = sourcePaths.map(path => readFileSync(resolve(root, path)))
const [geometry, intake] = sourceBytes.slice(0, 2).map(bytes => JSON.parse(bytes))
const downstreamBytes = readFileSync(downstreamPath)
const downstream = JSON.parse(downstreamBytes)
const { screenEastGroundWarningHydraulics: screen } = await import(pathToFileURL(resolve(root, sourcePaths[2])))
const [startX, startBedZMm] = geometry.highProfileXZMm.at(-1)
const reach = geometry.extendedReach
const endBedZMm = startBedZMm - reach.lengthMm / reach.fallDenominator
const flowsLps = [intake.incoming.duty, intake.incoming.longBackup]
const request = {
  flowsLps,
  reach: { startBedZMm, endBedZMm, lengthMm: reach.lengthMm,
    clearWidthMm: reach.adverseClearWidthMm, maximumInletHeadZMm: reach.maximumInletHeadZMm },
  outlet: { crestZMm: endBedZMm, clearWidthMm: geometry.adverseOutletClearWidthMm },
  chamberStageZMm, terminalTailwaterZMm: null,
}
const unknown = screen(request)
const upper = unknown.terminalTailwaterUpperZMm
const trial = downstream.rejectedSensitivity
assert(trial && Number.isFinite(trial.dividerCrestZMm) && Number.isFinite(trial.sharedStageZMm))
const epsilonMm = 0.000001
const stages = [...new Set([
  upper - epsilonMm, upper, upper + epsilonMm,
  Math.ceil(upper) - 1, Math.ceil(upper),
  trial.dividerCrestZMm - epsilonMm, trial.dividerCrestZMm,
  trial.dividerCrestZMm + epsilonMm, trial.sharedStageZMm,
])].sort((a, b) => a - b)
const sharedStageSweep = stages.map(terminalTailwaterZMm => {
  const result = screen({ ...request, terminalTailwaterZMm })
  return { stageZMm: terminalTailwaterZMm,
    highFreeDischargeReserveMm: result.terminalTailwaterReserveMm,
    rejectedTrialDividerReserveMm: trial.dividerCrestZMm - terminalTailwaterZMm,
    status: result.status, failures: result.failures,
    scope: 'Hydraulic screen only; trial divider is unadopted, unsealed and finite ends/bottom remain unbound.' }
})
const lo = unknown.minimumChamberStageExclusiveZMm
const hi = unknown.maximumChamberStageExclusiveZMm
assert(hi !== null)
const chamberSweep = [...new Set([lo - epsilonMm, lo, lo + epsilonMm,
  Math.floor(lo), Math.ceil(lo), chamberStageZMm,
  Math.floor(hi), Math.ceil(hi), hi - epsilonMm, hi, hi + epsilonMm])]
  .sort((a, b) => a - b).map(stage => {
    const result = screen({ ...request, chamberStageZMm: stage, terminalTailwaterZMm: upper - 1 })
    return { chamberStageZMm: stage, inletReserveMm: result.inletHeadReserveMm,
      outletReserveMm: result.outletHeadReserveMm, status: result.status, failures: result.failures }
  })
assert(sharedStageSweep.find(row => row.stageZMm === upper).failures.includes('terminal-tailwater-submerges-outlet'))
assert(sharedStageSweep.find(row => row.stageZMm === upper - epsilonMm).failures.length === 0)
assert(chamberSweep.find(row => row.chamberStageZMm === lo).failures.includes('outlet-stage-too-low'))
assert(chamberSweep.find(row => row.chamberStageZMm === hi).failures.includes('reach-stage-too-high'))
const blob = bytes => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
const report = {
  schema: 'rwt-east-ground-downstream-failure-sweep/1',
  mainHead: execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  inputs: Object.fromEntries([...sourcePaths.map((path, i) => [path, blob(sourceBytes[i])]),
    [relative(root, downstreamPath), blob(downstreamBytes)]]),
  applicability: 'Source-loaded finite hydraulic rejection screen; no site outfall, separator, dry exit or first harmful opening is inferred.',
  request, epsilonMm,
  mouths: { highX: geometry.chamber.planMm[0] + geometry.chamber.planMm[2], highY: [geometry.highLaneYRangeMm[0], geometry.highLaneYRangeMm[0] + geometry.outletClearWidthMm],
    lowX: geometry.ordinaryLanePlanMm[0] + geometry.ordinaryLanePlanMm[2],
    lowY: [geometry.ordinaryLanePlanMm[1], geometry.ordinaryLanePlanMm[1] + geometry.ordinaryLanePlanMm[3]] },
  strictBounds: { highTerminalStageUpperExclusiveZMm: upper,
    chamberStageLowerExclusiveZMm: lo, chamberStageUpperExclusiveZMm: hi },
  sharedStageSweep, chamberSweep,
  failureCases: {
    highBlocked: { capacityCreditedLps: 0, status: 'rejected',
      reason: 'A fully blocked emergency route has no credited receiving capacity. Native method requires positive clear width; zero width is outside its domain. No finite equilibrium or receiving stage is invented.' },
    lowBlocked: { fullDutyAssignedToHighLps: flowsLps, status: 'withheld',
      conditions: ['High route remains unblocked at its declared adverse clear width',
        'High chamber lies strictly inside the computed stage window',
        'High terminal tailwater remains strictly below computed free-discharge limit',
        'Physically independent receiving route, visible warning, dry exit and first vulnerable opening remain unbound'] },
    sharedDownstreamFlood: { status: 'rejected', firstHydraulicFailureZMm: upper,
      trialSharedStageZMm: trial.sharedStageZMm,
      highFreeDischargeReserveMm: upper - trial.sharedStageZMm,
      rejectedTrialDividerReserveMm: trial.dividerCrestZMm - trial.sharedStageZMm,
      reason: 'Shared downstream stage removes high free discharge before reaching the rejected trial divider crest.' },
  },
  wholeRouteAdmission: 'withheld', warningBeforeHarm: 'withheld', dryEscape: 'withheld',
}
if (args.includes('--drainable-chamber')) {
  // Comparison only: straighten the fall through the chamber without moving
  // either outer control. The current saved-document geometry stays pinned.
  const chamberLengthMm = geometry.chamber.planMm[2]
  const totalLengthMm = reach.lengthMm + chamberLengthMm
  const fallMm = startBedZMm - request.outlet.crestZMm
  const chamberInletBedZMm = startBedZMm - fallMm * reach.lengthMm / totalLengthMm
  const chamberFallMm = chamberInletBedZMm - request.outlet.crestZMm
  const endpointSensitivityMm = 5
  const adverseChamberFallMm = chamberFallMm - 2 * endpointSensitivityMm
  // Give the comparison the same tailwater sensitivity just below the strict
  // limit. This level represents no surveyed condition or installation margin.
  const hydraulics = screen({ ...request, reach: { ...request.reach, endBedZMm: chamberInletBedZMm },
    terminalTailwaterZMm: upper - 1 })
  report.drainableChamberComparison = {
    profileXZMm: [[startX, startBedZMm], [startX + reach.lengthMm, chamberInletBedZMm],
      [startX + totalLengthMm, request.outlet.crestZMm]],
    fallDenominator: totalLengthMm / fallMm,
    chamberFallMm, endpointSensitivityMm, adverseChamberFallMm,
    stageLimitsExclusiveZMm: [hydraulics.minimumChamberStageExclusiveZMm, hydraulics.maximumChamberStageExclusiveZMm],
    highTerminalStageUpperExclusiveZMm: hydraulics.terminalTailwaterUpperZMm,
    declaredStageInletReserveMm: hydraulics.inletHeadReserveMm,
    declaredStageOutletReserveMm: hydraulics.outletHeadReserveMm,
    status: adverseChamberFallMm > 0 && hydraulics.failures.length === 0 ? 'local-comparison' : 'rejected',
    wholeRouteAdmission: 'withheld',
  }
}
const output = JSON.stringify(report, null, 2) + '\n'
if (args.includes('--write')) writeFileSync(resolve(option('--write')), output)
else process.stdout.write(output)
