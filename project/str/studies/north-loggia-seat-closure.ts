import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { sha256SemanticFingerprint } from '../../../compiler/core/identity.js'
import { checkNorthLoggiaSeat, replayNorthLoggiaUplift, type NorthLoggiaSource, type NorthLoggiaSeatChoice, type PortalEnd } from '../../../compiler/reference-house/current-design/north-loggia-seat.js'
import type { EnvelopeArch } from '../../../compiler/reference-house/current-design/upper-envelope-core-kernel.js'
import { readCurrentDesignResolution } from '../../../compiler/reference-house/current-design/resolve.js'
import { readBoundOccupiedServices } from '../../../compiler/reference-house/current-design/occupied-services.js'
import { readSteelPrecastCase, runSteelPrecastCase } from '../../../compiler/reference-house/current-design/structural-steel-precast.js'

const read = (name: string) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'))
const choiceSource = 'north-loggia-seat-closure-inputs.json'
type CaseInput = {
  schema: 'str-north-loggia-seat-closure-inputs/1'
  sectionXMm: number
  rejectedControlXMm: number
  comparisonHead: string
  raisedSeat: NorthLoggiaSeatChoice
  successorPassages: { readonly westXMm: number; readonly eastXMm: number; readonly grossWidthMm: number;
    readonly finishDepthMm: number; readonly settingEachMm: number }
}

export function readNorthLoggiaSource() {
  const resolved = readCurrentDesignResolution()
  const request = readSteelPrecastCase(resolved)
  const result = runSteelPrecastCase(resolved, { ...request.comparison,
    settings: { ...request.comparison.settings, caseId: 'rear-endplate-upper-envelope-core-budget',
      schema: 'str-steel-precast-settings/10', serviceSpineSupport: 'masonry-ns-east', camberReserveMm: 25,
      rearEndPlate: read('rear-endplate-inputs.json'),
      upperWallEdits: read('upper-wall-termination-inputs.json'),
      upperEnvelopeCore: read('upper-envelope-core-inputs.json') },
  })
  const { house } = readBoundOccupiedServices(resolved)
  const m = house.model as unknown as {
    shell: number
    court: readonly number[]
    archOpeningRegister: { FIRST: readonly (EnvelopeArch & { readonly radialRingTrial: number })[] }
    roofDevelopment: { ridgeInset: number; overhang: number; totalNormal: number; pitch: number;
      eavesDatum: number; normalLayers: readonly (readonly [string, number])[] }
  }
  const { roofDevelopment: r } = m
  const native = result.wholeFloorGravity
  if (native.status !== 'computed-boundary-ledger' || !native.upperEnvelopeCoreStock || !native.envelopeReceiverPaths) {
    throw new TypeError('Expected the current steel/precast /10 upper masonry and receiver routes')
  }
  const routes = native.envelopeReceiverPaths
  const stock = native.upperEnvelopeCoreStock
  const portals = ([
    ['portal-court', 'court-north'],
    ['portal-garden', 'outer-north'],
  ] as const).map(([id, wallId]) => {
    const wall = stock.walls.find(w => w.id === wallId)
    if (!wall) throw new TypeError(`Missing envelope stock for ${wallId}`)
    const ends = ['west', 'east'].map(side => {
      const padId = `${id}/${side}` as PortalEnd['id']
      const pad = result.portalBearings.pads.find(p => p.id === padId)
      const seat = native.locatedPadInterfaces.find(p => p.padId === padId)
      const support = pad && result.geometry.floorSupportWalls.find(w => w.id === pad.wallId)
      if (!pad || !seat?.planContactContained || !support) throw new TypeError(`Missing located current portal bearing ${padId}`)
      return { id: padId, wallId: pad.wallId, reactionXYMm: seat.reactionXYMm,
        steelContactXYXYMm: seat.beamContactXYXYMm, padXYXYMm: seat.rectXYXYMm,
        padTopZMm: pad.topMm, padBottomZMm: pad.bottomMm, wallCoreXMm: support.core,
        wallExtentYMm: [support.a[1], support.b[1]],
        lowerReceiver: 'compression-only-pad' as const, footingId: null }
    })
    const contactIds = new Set(routes.filter(row => row.wallId === wallId && row.receiverId === id
      && row.kind === 'finite-steel-plan-contact').map(row => row.pieceId))
    const contactCells = wall.pieces.filter(p => contactIds.has(p.id)).map(p => ({ id: p.id, rect: p.rectXYXYMm }))
    return { id, wallId, wallFacesYMm: [wall.rectXYXYMm[1], wall.rectXYXYMm[3]] as const,
      seatYMm: ends[1].reactionXYMm[1], ends: [ends[0], ends[1]] as const, contactCells }
  })
  const source: NorthLoggiaSource = {
    roof: { shell: m.shell, courtInset: m.court[0], ridgeInset: r.ridgeInset, overhang: r.overhang,
      pitchDeg: r.pitch, buildDepth: r.totalNormal / Math.cos(r.pitch * Math.PI / 180), eaves: r.eavesDatum + result.vertical.deltaMm },
    normalLayersMm: r.normalLayers, firstFflZMm: result.vertical.firstFflMm,
    steelTopZMm: result.section.portalSteelTopMm, steelBottomZMm: result.section.portalSteelBottomMm,
    upperBedAtSteelMm: result.settings.bearingBedMm, portals,
    firstArches: m.archOpeningRegister.FIRST.map(arch => ({ ...arch, radialRingMm: arch.radialRingTrial })),
  }
  if (source.roof.eaves !== result.vertical.eavesMm) throw new TypeError('Roof geometry and native /10 eave datum disagree')
  return { basis: result.source, source, floorUnits: result.precastFloor.units }
}

export function replayNorthLoggiaClosure(input: CaseInput = read(choiceSource)) {
  return replayNorthLoggiaFromSource(readNorthLoggiaSource(), input)
}

export function replayNorthLoggiaFromSource({ basis, source, floorUnits }: ReturnType<typeof readNorthLoggiaSource>, input: CaseInput) {
  if (input.schema !== 'str-north-loggia-seat-closure-inputs/1' || !/^[0-9a-f]{40}$/.test(input.comparisonHead)
    || !Number.isFinite(input.rejectedControlXMm) || input.rejectedControlXMm <= input.sectionXMm) {
    throw new TypeError('Expected a versioned inboard section and a separate east comparison control')
  }
  const { sectionXMm: x, raisedSeat } = input
  const section = checkNorthLoggiaSeat(source, x, raisedSeat)
  const current = checkNorthLoggiaSeat(source, x, null)
  const raisedUplift = replayNorthLoggiaUplift(section, raisedSeat, 'portal-court', 1)
  const proposedLowerHolds = {
    'portal-court/west': 'proposed', 'portal-court/east': 'proposed',
    'portal-garden/west': 'proposed', 'portal-garden/east': 'proposed',
  } as const
  const successor: NorthLoggiaSeatChoice = { ...raisedSeat, heelCapture: 'proposed', transferToPortal: 'proposed',
    footingCapture: proposedLowerHolds }
  const successorUplift = replayNorthLoggiaUplift(checkNorthLoggiaSeat(source, x, successor), successor, 'portal-court', 1)
  const removed: NorthLoggiaSeatChoice = { ...successor, footingCapture: { ...proposedLowerHolds, 'portal-court/east': 'unlocated' } }
  const upliftWithoutLowerRestraint = replayNorthLoggiaUplift(section, removed, 'portal-court', 1)
  const passage = input.successorPassages
  const { westXMm, eastXMm, grossWidthMm, finishDepthMm, settingEachMm } = passage
  if (![westXMm, eastXMm, grossWidthMm, finishDepthMm, settingEachMm].every(Number.isFinite)
    || westXMm >= eastXMm || grossWidthMm <= 0 || finishDepthMm < 0 || settingEachMm < 0) {
    throw new TypeError('Expected a finite proposed dry-side passage for each lower restraint')
  }
  const half = grossWidthMm / 2
  const successorPassages = source.portals.flatMap(portal => portal.ends.map(end => {
    const west = end.id.endsWith('/west'), x = west ? westXMm : eastXMm, y = end.reactionXYMm[1]
    const grossPassageXYXYMm = [x - half, y - half, x + half, y + half] as const
    const unitTerritoryClashes = floorUnits.flatMap(unit => {
      const [xMin, yMin, xMax, yMax] = unit.rect
      const widthMm = Math.min(xMax, x + half) - Math.max(xMin, x - half)
      const depthMm = Math.min(yMax, y + half) - Math.max(yMin, y - half)
      return widthMm > 0 && depthMm > 0 ? [{ unitId: unit.id, widthMm, depthMm }] : []
    })
    const distanceToCoreMm = west ? end.wallCoreXMm[0] - (x + half) : (x - half) - end.wallCoreXMm[1]
    return { endId: end.id, centreXYMm: [x, y], grossPassageXYXYMm, unitTerritoryClashes,
      reserveAfterFinishAndSettingMm: distanceToCoreMm - finishDepthMm - settingEachMm }
  }))
  return { source: { ...basis, comparisonHead: input.comparisonHead, choiceSource, choiceDigest: sha256SemanticFingerprint(input) },
    section, successorPassages, separateHistoricalControl: { xMm: input.rejectedControlXMm, offsetEastMm: input.rejectedControlXMm - x },
    replays: { current, raisedUplift, successorUplift, upliftWithoutLowerRestraint } }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  process.stdout.write(JSON.stringify(replayNorthLoggiaClosure(), null, 2) + '\n')
}
