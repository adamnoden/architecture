import type { DrawingLine, DrawingSceneV2, DrawingText, PaperPoint } from '../../publication-drawing-v2/model.js'

type Pair = readonly [number, number]
type XYZ = readonly [number, number, number]
type Plan = readonly [number, number, number, number]

export interface EastGroundWarningDrawingInput {
  schedule: {
    start: number
    end: number
    bed: number
    endBed: number
    crest: number
    low: Pair
    high: Pair
    flows: readonly {
      flowLps: number
      faultWater: number
      ordinaryReserve: number
      faultReserve: number
      low: readonly [{ requiredHead: number }, { requiredHead: number }]
    }[]
  }
  basinPlanMm: Plan
  deckPlanMm: Plan | null
  portal: { id: string; xMm: number; finishedYMm: Pair; sillZMm: number | null; walkingDeckZMm: number }
  observation: null | {
    feetXYZMm: XYZ
    eyeXYZMm: XYZ
    approachXYZMm: readonly XYZ[]
    landingPlanMm: Plan
    guard: { xRangeMm: Pair; yMm: number; clearSlotXMm: Pair | null; toeZMm: Pair; railZMm: Pair }
    targetXYZMm: readonly [XYZ, XYZ]
    status: string
    approachStatus?: string
  }
  candidate: null | {
    highProfileXZMm: readonly Pair[]
    highLaneYMm: Pair
    channelPlanMm: Plan
    channelEndBedZMm?: number
    chamberPlanMm: Plan
    chamberRimZMm?: number
    ordinaryLanePlanMm: Plan
    outletCrestZMm: number
    outletClearWidthMm: number
    outletXMm: number | null
    terminalEdgeXyMm?: readonly [Pair, Pair] | null
  }
  hydraulics: null | {
    status: string
    chamberStageZMm: number | null
    terminalTailwaterZMm: number | null
    terminalTailwaterUpperZMm: number | null
    minimumChamberStageExclusiveZMm: number | null
    maximumChamberStageExclusiveZMm: number | null
    failures: readonly string[]
  }
  status: 'rejected' | 'withheld'
  diagnosticCodes: readonly string[]
}

const scale = 50
const sourceId = 'RWT-EAST-GROUND-WARNING'
const format = (value: number) => String(Number(value.toFixed(3)))
const level = (value: number | null) => value === null ? 'unknown' : `Z${format(value)}`
const span = ([near, far]: Pair) => `${format(near)}–${format(far)}`

function line(id: string, a: PaperPoint, b: PaperPoint, role: DrawingLine['role'] = 'primary',
  dash: DrawingLine['dash'] = 'none', metadata?: DrawingLine['metadata']): DrawingLine {
  return { kind: 'line', id, a, b, role, dash, metadata }
}

function text(id: string, x: number, y: number, value: string, role: DrawingText['role'] = 'note',
  metadata?: DrawingText['metadata']): DrawingText {
  return { kind: 'text', id, x, y, value, role, metadata }
}

function chain<T>(id: string, points: readonly T[], project: (point: T) => PaperPoint,
  role: DrawingLine['role'], dash: DrawingLine['dash'] = 'none'): DrawingLine[] {
  return points.slice(1).map((point, index) => line(`${id}-${index}`, project(points[index]), project(point), role, dash))
}

function renderPlan(input: EastGroundWarningDrawingInput): DrawingSceneV2 {
  const { schedule, basinPlanMm, deckPlanMm, portal, observation, candidate, hydraulics, status } = input
  const lanePlan = (ys: Pair): Plan => [schedule.start, ys[0], schedule.end - schedule.start, ys[1] - ys[0]]
  const [basinX, basinY, basinWidth, basinDepth] = basinPlanMm
  const plans = [basinPlanMm, deckPlanMm, observation?.landingPlanMm, candidate?.chamberPlanMm,
    candidate?.channelPlanMm, candidate?.ordinaryLanePlanMm].filter((plan): plan is Plan => plan != null)
  const maxX = Math.max(schedule.end, ...plans.map(([x, , width]) => x + width))
  const minY = Math.min(portal.finishedYMm[0], ...plans.map(([, y]) => y))
  const maxY = Math.max(portal.finishedYMm[1], ...plans.map(([, y, , depth]) => y + depth))
  const point = ([x, y]: Pair | XYZ) => ({ x: 16 + (x - portal.xMm) / scale, y: 23 + (maxY - y) / scale })
  const endY = point([portal.xMm, minY]).y
  const outline = (id: string, [x, y, width, depth]: Plan,
    dash: DrawingLine['dash'] = 'none'): DrawingSceneV2['primitives'][number] => ({
      kind: 'rect', id, ...point([x, y + depth]), width: width / scale, height: depth / scale,
      stroke: 'secondary', dash, metadata: { xMm: x, yMm: y, widthMm: width, depthMm: depth },
    })
  const [lowStartY, lowEndY] = schedule.low
  const [highStartY, highEndY] = schedule.high
  const lowMiddleY = (lowStartY + lowEndY) / 2
  const highMiddleY = candidate ? (candidate.highLaneYMm[0] + candidate.highLaneYMm[1]) / 2 : (highStartY + highEndY) / 2
  const arrow = (id: string, x: number, y: number) => [
    line(`${id}-north`, point([x - 150, y + 75]), point([x, y])),
    line(`${id}-south`, point([x - 150, y - 75]), point([x, y])),
  ]
  const primitives: DrawingSceneV2['primitives'] = [
    text('title', 16, 8, 'East ground outlet · plan', 'label'),
    text('scope', 16, 15, '1:50 · mm · east follows increasing X · pre-site comparison'),
    outline('source-basin', basinPlanMm),
    outline('source-low-lane', lanePlan(schedule.low)),
    outline('source-high-lane', lanePlan(schedule.high), 'provisional'),
    line('source-portal', point([portal.xMm, portal.finishedYMm[0]]), point([portal.xMm, portal.finishedYMm[1]]), 'cut', 'none',
      { openingId: portal.id, xMm: portal.xMm, sillZMm: portal.sillZMm ?? undefined }),
    line('normal-direction', point([schedule.start, lowMiddleY]), point([schedule.end, lowMiddleY]), 'secondary', 'datum'),
    line('backup-direction', point([schedule.start, highMiddleY]), point([schedule.end, highMiddleY]), 'primary'),
    ...arrow('normal-direction-arrow', schedule.end, lowMiddleY),
    ...arrow('backup-direction-arrow', schedule.end, highMiddleY),
    text('basin-marker', point([basinX + basinWidth / 2, basinY + basinDepth / 2]).x,
      point([basinX, basinY + basinDepth / 2]).y, 'Receiver'),
    text('source-geometry-key', 16, endY + 9,
      `HAD portal X${portal.xMm}, finished Y${span(portal.finishedYMm)}. Sill ${level(portal.sillZMm)}. Basin X${basinX}–${basinX + basinWidth}, Y${basinY}–${basinY + basinDepth}.`),
    text('source-lane-key', 16, endY + 16,
      `Normal low lane (dash-dot) Y${span(schedule.low)}. Blocked low mouth → high crest (solid) Y${span(schedule.high)}. Source boundary X${schedule.end}.`),
  ]
  if (deckPlanMm) {
    const [x, y, , depth] = deckPlanMm
    const deckLabel = point([x, y + depth])
    primitives.push(outline('had-upper-deck', deckPlanMm, 'overhead'),
      text('had-upper-deck-marker', deckLabel.x + 3, deckLabel.y + 6, 'Occupied upper deck · above receiver'))
  }
  if (candidate) {
    const [channelX, , channelLength] = candidate.channelPlanMm
    const [chamberX, chamberY, , chamberDepth] = candidate.chamberPlanMm
    const chamberLabel = point([chamberX, chamberY + chamberDepth])
    const stage = hydraulics?.chamberStageZMm ?? null
    primitives.push(outline('trial-chamber', candidate.chamberPlanMm), outline('trial-high-extension', candidate.channelPlanMm),
      outline('trial-ordinary-reservation', candidate.ordinaryLanePlanMm, 'overhead'),
      line('trial-flow-direction', point([schedule.end, highMiddleY]), point([channelX + channelLength, highMiddleY])),
      ...arrow('trial-flow-arrow', channelX + channelLength, highMiddleY),
      text('trial-chamber-status', chamberLabel.x, chamberLabel.y - 4, `Trial chamber ${level(stage)} · ${status}`, 'marker',
        { stageZMm: stage ?? undefined, status }),
      text('trial-route-key', 16, endY + 23,
        `High reach Y${span(candidate.highLaneYMm)} → trial chamber X${candidate.chamberPlanMm[0]}–${candidate.chamberPlanMm[0] + candidate.chamberPlanMm[2]}. Ordinary route kept separate.`))
    if (candidate.terminalEdgeXyMm) {
      const [a, b] = candidate.terminalEdgeXyMm
      primitives.push(line('trial-terminal-edge', point(a), point(b), 'cut', 'none', { crestZMm: candidate.outletCrestZMm }))
    }
  }
  if (observation) {
    const [first, last] = observation.targetXYZMm
    const observer = point(observation.feetXYZMm)
    const guard = observation.guard
    primitives.push(outline('trial-upper-landing', observation.landingPlanMm, 'overhead'),
      ...chain('trial-dry-approach', observation.approachXYZMm, point, 'primary', 'provisional'),
      line('trial-guard-plane', point([guard.xRangeMm[0], guard.yMm]), point([guard.xRangeMm[1], guard.yMm]), 'profile'),
      line('trial-lip', point(first), point(last), 'cut', 'none', { xMm: first[0], zMm: first[2] }),
      line('trial-sight-near', point(observation.eyeXYZMm), point(first), 'secondary', 'provisional'),
      line('trial-sight-far', point(observation.eyeXYZMm), point(last), 'secondary', 'provisional'),
      text('observer-marker', observer.x + 2, observer.y - 2, 'Standing trial', 'marker'),
      text('observation-key', 16, endY + 30,
        `Standing trial (${observation.feetXYZMm.join(', ')}), closed-cover route. Sight fan to whole lip X${first[0]}, Y${first[1]}–${last[1]}, ${level(first[2])}.`),
      text('guard-key', 16, endY + 37,
        `Guard Y${guard.yMm}${guard.clearSlotXMm ? `, comparison slot X${span(guard.clearSlotXMm)}` : ''}. Plane, route and sight fan are trial geometry. Access from the plot remains held.`),
      text('observation-status', 16, endY + 44,
        `Sightline screen: ${observation.status}.${observation.approachStatus ? ` Approach screen: ${observation.approachStatus}.` : ''}`,
        'note', { status: observation.status, approachStatus: observation.approachStatus }))
  } else {
    primitives.push(text('observation-held', 16, endY + 30, 'Retained case has no authored dry position or view of a blockage signal.'))
  }
  return { widthMm: Math.max(234, point([maxX, minY]).x + 16), heightMm: endY + 52,
    viewId: 'RWT-EAST-GROUND-WARNING-PLAN', sourceId, scaleDenominator: scale,
    title: 'East ground blocked outlet plan', description: 'Occupied HAD portal, RWT receiving lanes and optional dry-side observation and emergency continuation trial. Connected entry and final site route remain unassessed.',
    primitives }
}

function renderSection(input: EastGroundWarningDrawingInput): DrawingSceneV2 {
  const { schedule, basinPlanMm, portal, candidate, observation, hydraulics, status, diagnosticCodes } = input
  const [basinX, , basinWidth] = basinPlanMm
  const endX = candidate ? candidate.chamberPlanMm[0] + candidate.chamberPlanMm[2] : schedule.end
  const point = ([x, z]: Pair) => ({ x: 16 + (x - portal.xMm) / scale, y: 26 + (portal.walkingDeckZMm - z) / scale })
  const geometryBottom = Math.min(schedule.endBed, ...(candidate?.highProfileXZMm.map(([, z]) => z) ?? []),
    candidate?.outletCrestZMm ?? schedule.endBed, candidate?.channelEndBedZMm ?? schedule.endBed)
  const notesY = point([endX, geometryBottom]).y + 17
  const sectionLine = (id: string, a: Pair, b: Pair, dash: DrawingLine['dash'] = 'none',
    role: DrawingLine['role'] = 'primary', metadata?: DrawingLine['metadata']) => line(id, point(a), point(b), role, dash, metadata)
  const contour = input.deckPlanMm
  const primitives: DrawingSceneV2['primitives'] = [
    text('title', 16, 8, 'East ground outlet · longitudinal section', 'label'),
    text('scope', 16, 15, `1:50 · mm · occupied HAD walking deck ${level(portal.walkingDeckZMm)} · low and high profiles projected together`),
    sectionLine('source-portal-plane', [portal.xMm, portal.walkingDeckZMm], [portal.xMm, schedule.bed], 'datum', 'secondary'),
    sectionLine('source-basin-bed', [basinX, schedule.bed], [basinX + basinWidth, schedule.bed]),
    sectionLine('source-low-bed', [schedule.start, schedule.bed], [schedule.end, schedule.endBed], 'datum', 'secondary'),
    sectionLine('source-high-crest', [schedule.start, schedule.bed], [schedule.start, schedule.crest], 'none', 'cut'),
    text('source-portal-marker', 16, 22, 'HAD portal'),
    text('source-high-crest-marker', point([schedule.start, schedule.crest]).x - 8, point([schedule.start, schedule.crest]).y - 3, 'High crest'),
    text('source-geometry-key', 16, notesY,
      `Receiver bed ${level(schedule.bed)}. Normal low mouth X${schedule.start}. High control X${schedule.start}/${level(schedule.crest)}. Low boundary X${schedule.end}/${level(schedule.endBed)} bed.`),
  ]
  if (contour) {
    const [deckX, , deckWidth] = contour
    primitives.push(sectionLine('source-walking-deck', [deckX, portal.walkingDeckZMm], [deckX + deckWidth, portal.walkingDeckZMm], 'overhead', 'secondary'))
  }
  for (const [index, event] of schedule.flows.entries()) {
    const [full, half] = event.low
    const basinMiddleX = basinX + basinWidth / 2
    primitives.push(
      sectionLine(`normal-clear-required-head-${index}`, [basinX, full.requiredHead], [basinMiddleX, full.requiredHead],
        'datum', 'secondary', { flowLps: event.flowLps, requiredHeadZMm: full.requiredHead }),
      sectionLine(`normal-half-required-head-${index}`, [basinMiddleX, half.requiredHead], [schedule.start, half.requiredHead],
        'datum', 'secondary', { flowLps: event.flowLps, requiredHeadZMm: half.requiredHead }),
      sectionLine(`fault-pool-${index}`, [basinX, event.faultWater], [schedule.start, event.faultWater],
        index === 0 ? 'none' : 'provisional', 'primary', { flowLps: event.flowLps, zMm: event.faultWater }),
      text(`source-flow-${index}`, 16, notesY + 7 + index * 7,
        `${event.flowLps} L/s · low clear/half required inlet head ${level(full.requiredHead)} / ${level(half.requiredHead)} (cap ${level(half.requiredHead + event.ordinaryReserve)}). Low blocked pool estimate ${level(event.faultWater)} (cap ${level(event.faultWater + event.faultReserve)}).`),
    )
  }
  const sequenceY = notesY + 7 * (schedule.flows.length + 1)
  if (candidate) {
    const [channelX, , channelLength] = candidate.channelPlanMm
    const [chamberX, , chamberLength] = candidate.chamberPlanMm
    const entryX = channelX + channelLength
    const lastProfile = candidate.highProfileXZMm.at(-1)
    if (lastProfile) {
      primitives.push(...chain('trial-high-profile', candidate.highProfileXZMm, point, 'profile'),
        text('trial-reach-marker', point(lastProfile).x + 4, point(lastProfile).y - 5, 'Trial high reach'))
      if (lastProfile[0] === channelX && candidate.channelEndBedZMm !== undefined) {
        primitives.push(sectionLine('trial-high-reach-bed', lastProfile, [entryX, candidate.channelEndBedZMm]))
      }
    }
    const stage = hydraulics?.chamberStageZMm
    if (stage != null && stage >= geometryBottom - 250 && stage <= schedule.crest) {
      primitives.push(sectionLine('trial-chamber-stage', [entryX, stage], [chamberX + chamberLength, stage], 'datum', 'primary', { zMm: stage }))
    }
    if (candidate.chamberRimZMm !== undefined) {
      primitives.push(sectionLine('trial-chamber-rim-projection', [chamberX, candidate.chamberRimZMm],
        [chamberX + chamberLength, candidate.chamberRimZMm], 'overhead', 'secondary', { zMm: candidate.chamberRimZMm }))
    }
    if (candidate.outletXMm !== null) {
      const outlet = point([candidate.outletXMm, candidate.outletCrestZMm])
      primitives.push(sectionLine('trial-terminal-crest', [candidate.outletXMm - 80, candidate.outletCrestZMm],
        [candidate.outletXMm + 80, candidate.outletCrestZMm], 'none', 'cut', { xMm: candidate.outletXMm, zMm: candidate.outletCrestZMm }),
      text('terminal-marker', outlet.x + 4, outlet.y - 3, 'Trial outlet'))
      const tail = hydraulics?.terminalTailwaterZMm
      if (tail != null && tail >= geometryBottom - 250 && tail <= schedule.crest) {
        primitives.push(sectionLine('trial-terminal-tailwater', [candidate.outletXMm + 100, tail],
          [candidate.outletXMm + 750, tail], 'datum', 'secondary', { zMm: tail, declaredComparison: true }))
      }
    }
    if (observation) {
      const [x, , z] = observation.targetXYZMm[0]
      primitives.push(sectionLine('trial-lip-section', [x - 70, z], [x + 70, z], 'none', 'cut', { xMm: x, zMm: z }),
        text('trial-lip-marker', point([x, z]).x - 4, point([x, z]).y - 3, 'Lip'))
    }
    primitives.push(text('sequence-1', 16, sequenceY,
      'Normal comparison uses the separate low route. Ponding behind a stopped low mouth can feed the high crest.'),
    text('sequence-2', 16, sequenceY + 7,
      'Warning trial: the exposed lip is the proposed signal. View and access are conditional. Local water stage, arrival and reliable wetting remain held.'),
    text('sequence-3', 16, sequenceY + 14,
      `Escalation trial: high reach ends X${entryX}${candidate.channelEndBedZMm === undefined ? '' : `/${level(candidate.channelEndBedZMm)}`} at the open chamber.`),
    text('sequence-4', 16, sequenceY + 21,
      `Terminal crest ${level(candidate.outletCrestZMm)}${candidate.outletXMm === null ? ', position unlocated' : ` at X${candidate.outletXMm}`}, ${candidate.outletClearWidthMm} clear. Connection to a safe final destination is unassessed.`))
  } else {
    primitives.push(text('sequence-1', 16, sequenceY,
      'Normal: low mouth available. Blocked: a separate high crest is represented. The source supplies no reliable visible signal or connected first-harm level.'),
    text('sequence-2', 16, sequenceY + 7, 'Downstream grade, retaining works and the receiving destination remain unassessed.'))
  }
  if (hydraulics) {
    const valueY = sequenceY + 30
    const { minimumChamberStageExclusiveZMm: minimum, maximumChamberStageExclusiveZMm: maximum,
      chamberStageZMm: stage, terminalTailwaterZMm: tail, terminalTailwaterUpperZMm: tailLimit } = hydraulics
    primitives.push(text('chamber-limits', 16, valueY,
      `Chamber stage ${level(stage)}. ${minimum === null || maximum === null ? 'Strict window unavailable.' : `Strict screen: ${level(minimum)} < chamber < ${level(maximum)}, rounded.`} Bounds use declared flow and clear width.`, 'note',
      { minimumExclusiveZMm: minimum ?? undefined, maximumExclusiveZMm: maximum ?? undefined, stageZMm: stage ?? undefined }),
    text('terminal-limits', 16, valueY + 7,
      `Independent terminal tail ${level(tail)}. Must remain below ${level(tailLimit)}. Free terminal and separate ultimate destinations require evidence.`, 'note',
      { tailwaterZMm: tail ?? undefined, upperExclusiveZMm: tailLimit ?? undefined }),
    text('hydraulic-comparison-status', 16, valueY + 14,
      `Hydraulic screen: ${hydraulics.status}${hydraulics.failures.length ? ` · ${hydraulics.failures.join(' / ')}` : ''}.`, 'note',
      { status: hydraulics.status, failures: hydraulics.failures.join(' ') }))
  }
  primitives.push(text('status', 16, sequenceY + 53,
    `Overall: ${status}. Portal sill ${level(portal.sillZMm)}. First connected harm and warning before harm remain unassessed.`,
    'marker', { status, diagnostics: diagnosticCodes.join(' ') }))
  return { widthMm: Math.max(250, point([endX + 1000, 0]).x + 16), heightMm: sequenceY + 62,
    viewId: 'RWT-EAST-GROUND-WARNING-SECTION', sourceId, scaleDenominator: scale,
    title: 'East ground blocked outlet longitudinal section', description: 'Existing low and high controls, optional raised lip and continuation, plus distinct chamber-stage and terminal-tailwater checks. A level comparison cannot establish wetting of a connected opening.',
    primitives }
}

export function renderEastGroundWarningScenes(input: EastGroundWarningDrawingInput) {
  return { warningPlanDrawing: renderPlan(input), warningSectionDrawing: renderSection(input) }
}
