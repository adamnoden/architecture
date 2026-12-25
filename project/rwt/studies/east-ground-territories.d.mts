import type { EastGroundWarningHydraulicResult, EastGroundWarningHydraulicInput } from './east-ground-warning-hydraulics.mjs'
type Pair=readonly [number,number]
type Plan=readonly [number,number,number,number]
type Failure='none'|'high-blocked'|'low-blocked'|'shared-obstruction'
type Profile=readonly Pair[]
interface TerritoryCandidate {
  readonly outletXMm:number|null
  readonly terminalEdgeXyMm:readonly [Pair,Pair]|null
  readonly ordinaryLanePlanMm:Plan
  readonly channelPlanMm:Plan
  readonly chamberPlanMm:Plan
  readonly outletCrestZMm:number
  readonly reach:EastGroundWarningHydraulicInput['reach']
  readonly adverseOutletClearWidthMm:number
}
interface Liner {
  readonly id:string
  readonly clearPlanXYMm:Profile
  readonly outerPlanXYMm:Profile
  readonly sideWalls:readonly Profile[]
  readonly startXMm:number
  readonly endXMm:number
  readonly startYMm:Pair
  readonly endYMm:Pair
  readonly startClearWidthMm:number
  readonly endClearWidthMm:number
  readonly perpendicularWidthLowerBoundMm:number
  readonly floorProfileXZMm:Profile
  readonly wallCrestProfileXZMm:Profile
  readonly wallBottomProfileXZMm:Profile
  readonly baseBottomProfileXZMm:Profile
  readonly wallExtentXMm:Pair
  readonly crestMinimumZMm:number
  readonly adverseFallReserveMm:number
  readonly adverseInletDropReserveMm:number
  readonly authority:string
}
interface Survey {
  readonly status:'rejected'|'withheld'|'within-declared-envelope'
  readonly requirements:{
    readonly highMouthStageUpperExclusiveZMm:number
    readonly lowMouthStageUpperExclusiveZMm:number
    readonly highFinalStageUpperExclusiveZMm:number
    readonly lowFinalStageUpperExclusiveZMm:number
    readonly highNonspillCrestMinimumZMm:number
    readonly lowNonspillCrestMinimumZMm:number
    readonly lowestReconnectionSaddleRequiredStrictlyAboveZMm:number|null
    readonly inequalities:readonly string[]
  }
  readonly reserves:{
    readonly highMouthMm:number|null
    readonly lowMouthMm:number|null
    readonly highFinalMm:number|null
    readonly lowFinalMm:number|null
    readonly highNonspillMm:number|null
    readonly lowNonspillMm:number|null
    readonly reconnectionSaddleMm:number|null
  }
  readonly inputs:Readonly<Record<string,number|null>>
  readonly requiredPhysicalSurvey:readonly string[]
}
interface BoundHydraulics {
  readonly high:EastGroundWarningHydraulicResult & {readonly profileXZMm:Profile;readonly fallDenominator:number;readonly adverseChamberFallReserveMm:number}
  readonly low:{
    readonly first:EastGroundWarningHydraulicResult
    readonly second:EastGroundWarningHydraulicResult
    readonly breakBay:{readonly upstreamPlanMm:Plan;readonly catchPlanMm:Plan;readonly dropXMm:number;
      readonly crestZMm:number;readonly receivingBedZMm:number;readonly rimZMm:number;readonly rimReserveAtFirstStageMm:number|null;readonly access:string}
    readonly intermediateHeadUpperBoundZMm:number|null
    readonly profileXZMm:Profile
    readonly adverseFallReservesMm:readonly number[]
    readonly externalTailwaterUpperExclusiveZMm:number
    readonly adverseClearWidthMm:number
  }
  readonly highApron:EastGroundWarningHydraulicResult
  readonly lowApron:EastGroundWarningHydraulicResult
  readonly shallowApronRejection:{readonly dropMm:number;readonly high:EastGroundWarningHydraulicResult;readonly low:EastGroundWarningHydraulicResult}
  readonly lowAlternatives: {readonly continuousShallow:{readonly profileXZMm:Profile;readonly hydraulics:EastGroundWarningHydraulicResult}}
}
interface BoundLocal {
  readonly high:Liner
  readonly low:Liner
  readonly mouthGapMm:number
  readonly terminalGapMm:number
  readonly minimumDryGapMm:number|null
  readonly wallThicknessMm:number
}
export interface EastGroundTerritoriesResult {
  readonly schema:'rwt-east-ground-territories-result/1'
  readonly status:'rejected'|'withheld'
  readonly comparisonStatus?:'rejected'|'withheld'|'within-declared-local-geometry-and-screens'
  readonly hydraulics:BoundHydraulics|null
  readonly local:BoundLocal|null
  readonly survey:Survey|null
  readonly failure:Failure
  readonly failures:readonly string[]
  readonly holds:readonly string[]
  readonly flowReplay?:{readonly mode:string;readonly normalPath:{readonly highDutyLps:number;readonly lowDutyLps:number|readonly number[]};
    readonly faultPath:{readonly highDutyLps:number|readonly number[];readonly lowDutyLps:number};readonly note:string}
  readonly creditedAvailability?:{readonly high:'zero'|'conditional';readonly low:'zero'|'conditional'}
  readonly wholeRouteAdmission:'withheld'
  readonly independence?:'withheld'|'rejected'
  readonly warningBeforeHarm?:'withheld'
  readonly dryEscape?:'withheld'
  readonly siteAccepted?:false
  readonly installedAccepted?:false
}
export function assessEastGroundTerritories(input:{
  readonly source:unknown
  readonly expectedDatum:string
  readonly candidate:TerritoryCandidate|null
  readonly schedule:{readonly end:number;readonly endBed:number;readonly low:Pair}
  readonly flowsLps:readonly number[]
  readonly nativeLowCapZMm:number
  readonly chamberWaterZMm:number|null
  readonly downstreamWaterZMm:number|null
  readonly failure?:Failure
}):EastGroundTerritoriesResult
