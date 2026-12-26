/** Bounded typed bridge for the native floor integration tests. */
export interface RenewalCapTrial {
  readonly id: string
  readonly translationKnPerMm: readonly [number, number, number] | null
  readonly rotationKnmPerRad: readonly [number, number, number] | null
}
export const renewalCapTrials: readonly RenewalCapTrial[]
