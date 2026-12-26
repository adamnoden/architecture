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
  readonly protectedWitnessInput: string | null
  readonly conditionalWitness: string | null
  readonly unrelated: string
  readonly actualRenewal: null
}
export interface RenewalNativeAssemblyResult {
  readonly floorEvidenceCurrent: boolean
  readonly completeSourceCurrent: boolean
  readonly receipts: RenewalAssemblyReceipts
  readonly actualReleaseAuthority: false
  readonly carrierLockEngaged: true
  readonly pinReleaseAllowed: false
  readonly physicalAcceptance: false
}
export function compileRenewalAssembly(options?: {
  readonly floorEvidence?: ReturnType<typeof compileTwoHeadFloor> | null
  readonly trialList?: readonly RenewalCapTrial[]
  readonly previous?: RenewalAssemblyReceipts | null
}): RenewalNativeAssemblyResult
