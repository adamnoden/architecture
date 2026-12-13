export interface EastGroundWarningHydraulicInput {
  readonly flowsLps: readonly number[]
  readonly reach: {
    readonly startBedZMm: number
    readonly endBedZMm: number
    readonly lengthMm: number
    readonly clearWidthMm: number
    readonly maximumInletHeadZMm: number
  }
  readonly outlet: {
    readonly crestZMm: number
    readonly clearWidthMm: number
  }
  readonly chamberStageZMm: number | null
  readonly terminalTailwaterZMm: number | null
}

export type EastGroundWarningHydraulicFailure =
  | 'no-chamber-stage-window'
  | 'outlet-stage-too-low'
  | 'outside-subcritical-reach-domain'
  | 'reach-stage-too-high'
  | 'terminal-tailwater-submerges-outlet'

export type EastGroundWarningHydraulicHold = 'chamber-stage-unassessed' | 'terminal-tailwater-unassessed'

export interface EastGroundWarningHydraulicStageWindow {
  readonly minimumSubcriticalStageZMm: number
  readonly minimumChamberStageExclusiveZMm: number
  readonly maximumChamberStageExclusiveZMm: number | null
  readonly inletHeadReserveMm: number | null
  readonly outletHeadReserveMm: number | null
}

export interface EastGroundWarningHydraulicResult extends EastGroundWarningHydraulicStageWindow {
  readonly status: 'rejected-declared-screen' | 'withheld-missing-stage' | 'within-declared-screen'
  readonly chamberStageZMm: number | null
  readonly terminalTailwaterZMm: number | null
  readonly terminalTailwaterUpperZMm: number
  readonly terminalTailwaterReserveMm: number | null
  readonly failures: readonly EastGroundWarningHydraulicFailure[]
  readonly holds: readonly EastGroundWarningHydraulicHold[]
  readonly rows: readonly (EastGroundWarningHydraulicStageWindow & { readonly flowLps: number })[]
}

export function screenEastGroundWarningHydraulics(input: EastGroundWarningHydraulicInput): EastGroundWarningHydraulicResult
