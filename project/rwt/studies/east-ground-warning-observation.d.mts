type Point = readonly [number, number, number]
type Interval = readonly [number, number]

export interface EastGroundWarningObservationResult {
  readonly portal: {
    readonly id: string
    readonly planeXMm: number
    readonly finishedYMm: Interval
    readonly walkingDeckZMm: number
    readonly sillZMm: number | null
  }
  readonly geometry: null | {
    readonly observerFeetXYZMm: Point
    readonly observerEyeXYZMm: Point
    readonly approachPathXYZMm: readonly Point[]
    readonly landingPlanMm: readonly [number, number, number, number]
    readonly targetSegmentXYZMm: readonly [Point, Point] | null
    readonly normalSeparationMm: number | null
    readonly guard: {
      readonly planeYMm: number
      readonly extentXMm: Interval
      readonly adverseSlotXMm: Interval
      readonly toeZMm: Interval
      readonly topRailZMm: Interval
    }
  }
  readonly optical: {
    readonly status: 'withheld' | 'occluded' | 'declared-geometry-clear'
    readonly obstructionIds: readonly string[]
  }
  readonly approach: {
    readonly status: 'withheld' | 'blocked-or-unsupported' | 'declared-closed-cover-geometry-clear'
  }
  readonly qualifiedFirstHarmZMm: null
  readonly qualifiedWarningZMm: null
  readonly diagnostics: readonly string[]
}

export function assessEastGroundWarningObservation(input: {
  readonly had: unknown
  readonly receiving: unknown
  readonly candidate: unknown
  readonly targetSegmentXYZMm?: readonly [Point, Point] | null
  readonly opaqueGuard?: boolean
}): EastGroundWarningObservationResult
