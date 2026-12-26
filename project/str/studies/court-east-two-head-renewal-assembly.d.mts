/** Bounded native compiler adapter: source receipts, never physical approval. */
import type { compileTwoHeadFloor } from './court-east-two-head-floor.js'
import type { RenewalCapTrial } from './court-east-two-head-renewal-coupling.mjs'
export interface RenewalAssemblyReceipts {
  readonly pinElastic: string | null
  readonly railBudget: string
  readonly retainedShoeTool: string | null
  readonly floorGeometry: string
  readonly floorLoads: string
  readonly r2Boundary: string | null
  readonly r2SignedActions: string | null
  readonly capAttachmentGeometry: string
  readonly capAttachmentWrench: string | null
  readonly sourceFrame: string
  readonly capModes: string | null
  readonly axis: string
  readonly jointActionLedger: string | null
  readonly reciprocalGrid: string | null
  readonly r2MovementBinding: string | null
  readonly protectedWitnessInput: string | null
  readonly conditionalWitness: string | null
  readonly unrelated: string
  readonly actualRenewal: null
}
export type RenewalXYZ = readonly [number, number, number]
export interface RenewalR2MotionState {
  readonly receiverDatumReference: string
  readonly railDatumReference: string
  readonly receiverDisplacementMm: RenewalXYZ
  readonly railDisplacementMm: RenewalXYZ
  readonly additionalRelativeMovementMm: RenewalXYZ
  readonly relativeUncertaintyMm: RenewalXYZ
  readonly obstacleMovementAllowanceMm: RenewalXYZ
  readonly rotationSweepAllowanceMm: RenewalXYZ
  readonly thermalMovementAllowanceMm: RenewalXYZ
}
export interface RenewalR2MovementBinding {
  readonly scope: 'supplied-common-datum-conditional-trial-not-authenticated-measurement'
  readonly axes: 'global-XYZ-mm'
  readonly datumSource: 'authored-source-geometry-global-reference'
  readonly datumReference: string
  readonly protectedOperationScope: 'supplied-conservative-full-forward-and-reverse-operation-not-interpolated'
  readonly protectedOperationMovementBoundMm: RenewalXYZ
  readonly statesById: Readonly<Record<'unit-normal-pressure' | 'unit-normal-suction', RenewalR2MotionState>>
}
export interface RenewalR2MovementResult {
  readonly conditionalComparisonCovered: boolean
  readonly reason: string | null
  readonly receipt: string | null
  readonly actualCorrelatedR2Movement: null
  readonly actualFittedR2Accepted: false
}
export interface RenewalNativeAssemblyResult {
  readonly floorEvidenceCurrent: boolean
  readonly completeSourceCurrent: boolean
  readonly receipts: RenewalAssemblyReceipts
  readonly r2MovementBinding: RenewalR2MovementResult
  readonly actualReleaseAuthority: false
  readonly carrierLockEngaged: true
  readonly pinReleaseAllowed: false
  readonly physicalAcceptance: false
}
export function compileRenewalAssembly(options?: {
  readonly floorEvidence?: ReturnType<typeof compileTwoHeadFloor> | null
  readonly trialList?: readonly RenewalCapTrial[]
  readonly reciprocalGrid?: { readonly compliance: readonly (readonly number[])[], readonly offsetByState: Readonly<Record<string, readonly number[]>> } | null
  readonly r2Options?: { readonly movementMm?: RenewalXYZ | null }
  readonly r2MovementBinding?: RenewalR2MovementBinding | null
  readonly previous?: RenewalAssemblyReceipts | null
}): RenewalNativeAssemblyResult
