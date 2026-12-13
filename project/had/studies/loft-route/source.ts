import type { readStairRouteDocument } from '../../../../compiler/reference-house/current-design/engineering-document.js'
import { createNominalStairOccupationDefaults } from '../../../../compiler/reference-house/current-design/assemblies/stair-route-occupation.js'
import type { StairRouteGeometry } from '../../../../compiler/reference-house/current-design/stair-route.js'
import { sectionAssemblyChoices } from '../../../../compiler/reference-house/georgian/section-source.js'

type Stair = StairRouteGeometry['stair']
type Aperture = StairRouteGeometry['aperture']
type Loft = NonNullable<StairRouteGeometry['loftOption']>
type Rect = Aperture['rectanglesXYWHMm'][number]

/** Nominal trial choices in millimetres on the accepted southwest, ground-floor-zero datum. */
export const loftRouteInputs = {
  northShiftMm: 200,
  firstArrivalRouteId: 'top-to-bed4-door',
  standingBayXYWHMm: [1450, 1450, 3200, 1300],
  bayRouteEndYMm: 2150,
  stackedUndersideReserveMm: 250,
  guardHeightMm: 1100,
  alternateFlightWideningMm: 50,
  roofPitchDeg: 50,
  eavesRiseMm: 900,
  retainedPitchEavesRiseMm: 1950,
  steepComparison: { pitchDeg: 58, eavesRiseMm: 300 },
  finishedTrial: {
    eavesRiseMm: 1250,
    // The 620.7 mm build-up is a depth sensitivity from the separate occupied study.
    // No occupied geometry, member or bearing is assigned to this nominal opening.
    structureNormalMm: 620.7,
    finishNormalMm: 15,
    planSettingMm: 10,
    verticalSettingMm: 20,
    roughEdgeMoveMm: 30,
    inwardProjectionMm: 15,
    edgeReservationWidthMm: 150,
    arrivalHeader: {
      // Conditional receiver projections in nominal Rev 02. These are plan
      // territories for the next structural check, not a load transfer claim.
      axisYMm: 3917.5,
      widthMm: 101.8,
      memberDepthMm: 203.2,
      liningMm: 15,
      westSeat: { hostId: 'FIRST/outer-west', xMm: [282.5, 392.5] },
      eastSeat: { hostId: 'FIRST/court-south', xMm: [3872.5, 3982.5] },
    },
  },
  carrying: {
    cartonId: 'HAD/loft-carry-carton-770-100-2050',
    xyzMm: [770, 100, 2050],
    liftMm: 300,
    laydownCenterXYMm: [3540, 2150],
    returnAisleXMm: 2110,
    returnTurnYMm: 3300,
  },
} as const

function authorLowerRepair(original: StairRouteGeometry): StairRouteGeometry {
  const { northShiftMm } = loftRouteInputs
  const [x, y] = original.stair.originXYMm
  const stair: Stair = {
    ...original.stair,
    originXYMm: [x, y + northShiftMm],
    landingDepthMm: original.stair.landingDepthMm - northShiftMm,
  }
  const runMm = (stair.risers / 2 - 1) * stair.goingMm
  const widthMm = 2 * stair.flightWidthMm + stair.wellGapMm
  const courtDoorId = 'GROUND/grand-court-entry-south'
  const geometry: Omit<StairRouteGeometry, 'occupation'> = {
    ...original,
    id: 'HAD-STAIR-NOMINAL-NORTH-200-01',
    stair,
    aperture: {
      ...original.aperture,
      rectanglesXYWHMm: [[...stair.originXYMm, widthMm, runMm + stair.landingDepthMm]],
    },
    openings: original.openings.map(opening => opening.id === courtDoorId ? { ...opening, swing: 'right' } : opening),
  }
  const occupation = createNominalStairOccupationDefaults(geometry, original.occupation.furniture)
  return { ...geometry, occupation: {
    ...occupation,
    doorStates: occupation.doorStates.map(door => door.openingId === courtDoorId ? { ...door, state: 'open' } : door),
  } }
}

function authorSouthLoft(lower: StairRouteGeometry, flightWideningMm = 0) {
  const authored = loftRouteInputs
  const stair: Stair = {
    ...structuredClone(lower.stair), id: 'LOFT/stacked-return-stair',
    flightWidthMm: lower.stair.flightWidthMm + flightWideningMm,
    wellGapMm: lower.stair.wellGapMm - 2 * flightWideningMm,
  }
  const [x, y] = stair.originXYMm
  const { flightWidthMm, wellGapMm } = stair
  const tongueX = x + flightWidthMm + wellGapMm
  const tongueEast = tongueX + flightWidthMm
  const bay = authored.standingBayXYWHMm
  const [bayX, bayY, bayWidth, bayDepth] = bay
  const bayEast = bayX + bayWidth
  const bayNorth = bayY + bayDepth
  const tongueDepth = y - bayNorth
  const rail = lower.occupation.stairRailProjectionMm
  const tongue: Rect = [tongueX, bayNorth, flightWidthMm, tongueDepth]
  const guardRects: Record<string, Rect> = {
    'west-bay': [bayX - rail, bayY - rail, rail, bayDepth + 2 * rail],
    'east-bay': [bayEast, bayY - rail, rail, bayDepth + 2 * rail],
    south: [bayX, bayY - rail, bayWidth, rail],
    'north-west': [bayX, bayNorth, tongueX - bayX, rail],
    'north-east': [tongueEast, bayNorth, bayEast - tongueEast, rail],
    'tongue-west': [tongueX - rail, bayNorth + rail, rail, tongueDepth - rail],
    'tongue-east': [tongueEast, bayNorth + rail, rail, tongueDepth - rail],
  }
  const guards = Object.entries(guardRects).map(([name, xywhMm]) => ({
    id: `LOFT/guard-${name}`, role: 'guard' as const, xywhMm,
    bottomMm: lower.levels.storageDeckMm,
    topMm: lower.levels.storageDeckMm + authored.guardHeightMm,
  }))
  const arrival = lower.occupation.routes.find(route => route.id === authored.firstArrivalRouteId)
  if (arrival?.stairConnection !== 'top-start') throw new Error('Missing source-bound first arrival route')
  const bodyWidth = lower.occupation.personDiameterMm
  const bodyOnDeckX = tongueX + (flightWidthMm - rail) / 2
  const bodyOnDeckY = y - bodyWidth / 2
  const { cartonId, xyzMm, liftMm, laydownCenterXYMm, returnAisleXMm, returnTurnYMm } = authored.carrying
  const loft: Loft = {
    stair,
    aperture: { ...structuredClone(lower.aperture), id: 'LOFT/stair-aperture' },
    eavesRiseMm: authored.eavesRiseMm,
    routeBodyWidthMm: bodyWidth,
    upperArrivalDepthMm: flightWidthMm,
    routePointsXYMm: [[bodyOnDeckX, bodyOnDeckY], [bodyOnDeckX, authored.bayRouteEndYMm]],
    continuity: {
      firstArrivalRouteId: authored.firstArrivalRouteId,
      deck: { id: 'LOFT/south-deck', rectanglesXYWHMm: [tongue, bay] },
      standing: { id: 'LOFT/south-standing-bay', xywhMm: bay },
      undersideReserveMm: authored.stackedUndersideReserveMm,
      railProjectionMm: rail,
      guardHeightMm: authored.guardHeightMm,
      guardIds: guards.map(guard => guard.id),
      roofPitchDeg: authored.roofPitchDeg,
      carrying: { cartonId, xyzMm, liftMm, deposit: {
        centerXYMm: laydownCenterXYMm,
        returnPointsXYMm: [
          [returnAisleXMm, authored.bayRouteEndYMm], [returnAisleXMm, returnTurnYMm],
          [bodyOnDeckX, returnTurnYMm], [bodyOnDeckX, bodyOnDeckY],
        ],
      } },
    },
  }
  return { loft, guards }
}

export function authorLoftRouteComparisons<Document extends Pick<Awaited<ReturnType<typeof readStairRouteDocument>>, 'stages'>>(document: Document) {
  const native = document.stages.stairRoute.case
  const lower = authorLowerRepair(native)
  const { loft, guards } = authorSouthLoft(lower)
  const wider = authorSouthLoft(lower, loftRouteInputs.alternateFlightWideningMm)
  const { continuity } = loft
  if (!continuity) throw new Error('Missing authored loft continuity')
  const save = (caseInput: StairRouteGeometry) => ({ ...document, stages: { stairRoute: { case: caseInput } } })
  const candidate = (id: string, option: Loft, perimeter = guards) => save({
    ...lower, id: `HAD-LOFT-STACKED-RETURN-${id}`,
    obstructions: [...lower.obstructions, ...perimeter], loftOption: option,
  })
  const [openingX, openingY, openingWidth, openingLength] = loft.aperture.rectanglesXYWHMm[0]
  const flight = lower.stair.flightWidthMm
  const eastCeilingLipMm = 100
  const [tongue, bay] = continuity.deck.rectanglesXYWHMm
  const deckGapMm = 100
  const retainedPitch = lower.roof.pitchDeg
  const withRoof = (eavesRiseMm: number, roofPitchDeg: number = loftRouteInputs.roofPitchDeg): Loft => ({
    ...loft, eavesRiseMm, continuity: { ...continuity, roofPitchDeg },
  })
  const trial = loftRouteInputs.finishedTrial
  const section = (roughEdgeMoveMm: number) => {
    const requiredSolidIds = [
      'LOFT/east-edge-bearing-envelope-trial',
      'LOFT/east-ceiling-finish-trial',
      'LOFT/top-arrival-header-envelope-trial',
    ] as const
    const [courtInset] = lower.shell.courtXYWHMm
    const shell = lower.shell.sizeMm
    const finishedEast = openingX + openingWidth + roughEdgeMoveMm - trial.inwardProjectionMm
    const sideCeilingStart = finishedEast + trial.edgeReservationWidthMm
    const { storageDeckMm, upperCeilingMm } = lower.levels
    const header = trial.arrivalHeader
    const [headerStart] = header.westSeat.xMm
    const [, headerEnd] = header.eastSeat.xMm
    const solids = [
      {
        id: requiredSolidIds[0], role: 'bearing' as const,
        xywhMm: [finishedEast, openingY, trial.edgeReservationWidthMm, openingLength] satisfies Rect,
        bottomMm: upperCeilingMm, topMm: storageDeckMm - sectionAssemblyChoices.roofCeiling.deck,
      },
      {
        id: requiredSolidIds[1], role: 'ceiling' as const,
        xywhMm: [sideCeilingStart, openingY, courtInset - sideCeilingStart, openingLength] satisfies Rect,
        bottomMm: upperCeilingMm, topMm: storageDeckMm,
      },
      {
        id: requiredSolidIds[2], role: 'bearing' as const,
        xywhMm: [headerStart, header.axisYMm - header.widthMm / 2, headerEnd - headerStart, header.widthMm] satisfies Rect,
        bottomMm: upperCeilingMm - header.memberDepthMm - header.liningMm, topMm: upperCeilingMm,
      },
    ]
    return {
      id: 'LOFT/finished-west-section-trial',
      roof: {
        id: 'LOFT/finished-roof-field-trial',
        coverageXYWHMm: [
          [0, 0, shell, courtInset],
          [0, courtInset, courtInset, shell - 2 * courtInset],
          [shell - courtInset, courtInset, courtInset, shell - 2 * courtInset],
          [0, shell - courtInset, shell, courtInset],
        ] satisfies readonly Rect[],
        structureNormalMm: trial.structureNormalMm,
        finishNormalMm: trial.finishNormalMm,
      },
      setting: { planMm: trial.planSettingMm, verticalMm: trial.verticalSettingMm },
      requiredSolidIds,
      solids,
    }
  }
  const withFinishedSection = (riseMm: number, roughEdgeMoveMm: number): Loft => ({
    ...withRoof(riseMm), continuity: { ...continuity, finishedSection: section(roughEdgeMoveMm) },
  })
  return {
    native: save(native),
    north200: save(lower),
    south50Degree: candidate('SOUTH-50-900', loft),
    southWider: candidate('SOUTH-1150-WIDE', wider.loft, wider.guards),
    finishedEastTrim: candidate('FINISHED-EAST-TRIM-TRIAL', withFinishedSection(trial.eavesRiseMm, trial.roughEdgeMoveMm)),
    finishedDeepRoofAdverse: candidate('FINISHED-DEEP-ROOF-ADVERSE', withFinishedSection(loft.eavesRiseMm, trial.roughEdgeMoveMm)),
    finishedEastTrimAdverse: candidate('FINISHED-EAST-TRIM-ADVERSE', withFinishedSection(trial.eavesRiseMm, 0)),
    finishedSectionMissing: candidate('FINISHED-SECTION-MISSING', withRoof(trial.eavesRiseMm)),
    southSteep: candidate('SOUTH-58-300', withRoof(loftRouteInputs.steepComparison.eavesRiseMm, loftRouteInputs.steepComparison.pitchDeg)),
    southRetainedPitch: candidate('SOUTH-25-1950', withRoof(loftRouteInputs.retainedPitchEavesRiseMm, retainedPitch)),
    retainedRoofAdverse: candidate('RETAINED-ROOF', withRoof(0, retainedPitch)),
    lowRoofAdverse: candidate('LOW-ROOF', withRoof(600)),
    carryingRoofAdverse: candidate('CARRYING-ROOF', withRoof(700)),
    deckGapAdverse: candidate('DECK-GAP', { ...loft, continuity: { ...continuity,
      deck: { ...continuity.deck, rectanglesXYWHMm: [tongue, [bay[0], bay[1], bay[2], bay[3] - deckGapMm]] },
    } }),
    eastCeilingLipAdverse: candidate('CLIPPED-OPENING', { ...loft,
      aperture: { ...loft.aperture, rectanglesXYWHMm: [
        [openingX, openingY, openingWidth - flight, openingLength],
        [openingX + openingWidth - flight, openingY + eastCeilingLipMm, flight, openingLength - eastCeilingLipMm],
      ] },
    }),
  }
}

export async function readLoftRouteComparisons() {
  const [{ readStairRouteDocument }, { readGeorgianDesignSnapshot }] = await Promise.all([
    import('../../../../compiler/reference-house/current-design/engineering-document.js'),
    import('../../../../compiler/reference-house/current-design/georgian-source.js'),
  ])
  return authorLoftRouteComparisons(await readStairRouteDocument(readGeorgianDesignSnapshot()))
}
