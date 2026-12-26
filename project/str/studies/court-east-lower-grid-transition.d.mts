export interface LowerTransitionCandidate {
  readonly id: string
  readonly startX: number
  readonly endX: number
  readonly y: number
  readonly zWest: number
  readonly zEast: number
  readonly rampStartX: number
  readonly rampEndX: number
  readonly bendRadius: number
  readonly diameterMm: number
  readonly coverMm: number
  readonly barSettingMm: number
  readonly formSettingMm: number
  readonly coJigP37?: boolean
  readonly yEast?: number
  readonly localRearSouthAdditionMm?: number
  readonly localRearBottomAdditionMm?: number
  readonly localRearNorthFaceMm?: number
  readonly localRearX0?: number
  readonly localRearX1?: number
}
interface Crossing {
  readonly id:string
  readonly residualMm:number
  readonly requiredRelativeSetoutXYZMm: readonly [number,number,number]
}
interface LowerTransitionResult {
  readonly concreteEnvelopeFits:boolean
  readonly authoredTrialStockClear:boolean
  readonly coverReserveMm:{readonly west:number;readonly commonCaps:number;readonly east:number}
  readonly westAndEastStraightBeyondCapsMm:readonly [number,number]
  readonly minimum:Crossing
  readonly route:{readonly slope:number}
  readonly assemblyTrial:{
    readonly preclosureCoJigRequired:boolean
    readonly noThreadingBentBarThroughClosedHoops:true
    readonly clearanceAgainstHistoricalP30VerticalSweep:readonly {readonly id:string;readonly residualMm:number}[]
    readonly completeActualAssemblyAndClosureQualified:false
  }
  readonly fullActualCageAndDevelopmentAccepted:false
  readonly structuralAdequacyAccepted:false
  readonly independentCrossingReserve:readonly Crossing[]
  readonly localRearFormComparison:readonly [number,number,number,number,number,number]|null
}
export const trial:LowerTransitionCandidate
export const independentTrial:LowerTransitionCandidate
export function compileTransition(grid:unknown,restraint:unknown,layout:unknown,candidate?:LowerTransitionCandidate):LowerTransitionResult
export function compileLowerTransitionStudy(grid:unknown,restraint:unknown,layout:unknown):{
  readonly selected:LowerTransitionResult
  readonly adverse:{
    readonly independentSamePath:LowerTransitionResult
    readonly earlierIndependentElevation:LowerTransitionResult
    readonly independentForms:LowerTransitionResult
    readonly obliqueIndependentCover:LowerTransitionResult
  }
  readonly proposedLocalRearForm:{
    readonly comparison:LowerTransitionResult
    readonly dryStock:{
      readonly entireAddedGridStockM3:number
      readonly addedGridStockBelowSlabM3:number
      readonly actualServicesAndHeaveLocalClearancesQualified:false
    }
    readonly adopted:false
  }
}
