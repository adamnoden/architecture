export interface DownstreamMouth {
  readonly xMm: number
  readonly yRangeMm: readonly [number, number]
  readonly freeDischargeStageUpperExclusiveZMm: number | null
}
export function assessEastGroundDownstream(input: {
  source: unknown
  expectedDatum: string
  mouths: { high: DownstreamMouth; low: DownstreamMouth } | null
  failure?: 'none' | 'high-blocked' | 'low-blocked' | 'shared-obstruction'
}): {
  schema: string
  status: 'rejected' | 'withheld'
  failure: string
  emergencyAvailability: 'rejected' | 'withheld'
  mouths: unknown
  planGapMm: number | null
  separator: null | { upstreamGapMm: number | null; downstreamGapMm: number | null; underflowGapMm: number | null; crestReserveAtSensitivityMm: number }
  rejectedSensitivity: { dividerReserveMm: number; highFreeDischargeReserveMm: number | null; status: string }
  failures: string[]
  holds: string[]
  independence: 'rejected' | 'withheld'
  firstHarmMarginMm: null
  dryExitMarginMm: null
  warningBeforeHarm: 'withheld'
  dryEscape: 'withheld'
  scope: string
}
