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
    readonly highMouthStageLowerExclusiveZMm:number|null
    readonly lowMouthStageLowerExclusiveZMm:number|null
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
  readonly apronRatings:{readonly high:EastGroundWarningHydraulicResult|null;readonly low:EastGroundWarningHydraulicResult|null}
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
type Point3=readonly [number,number,number]
type SiteRouteId='high'|'low'|'north'
interface SiteAnchor {
  readonly centreXYZMm:readonly [number,number,number|null]
  readonly clearWidthMm:number
  readonly cut:string
  readonly axis:0|1
  readonly transverseOccupiedRangeMm:Pair
}
interface SiteSegment {
  readonly physicalComponentId:string
  readonly hydraulicBodyId:string
  readonly ratingEvidenceRef:string|null
  readonly fromXYZMm:Point3
  readonly toXYZMm:Point3
  readonly occupiedPlanMm:Plan
  readonly minimumCapacityLps:number|null
  readonly maximumAdverseStageZMm:number|null
  readonly minimumNonspillCrestZMm:number|null
  readonly nonspillReserveMm:number|null
}
interface SiteTopology {
  readonly status:'withheld'|'rejected'|'within-declared-site-envelope'
  readonly requirements:{
    readonly routeAnchors:Readonly<Record<SiteRouteId,SiteAnchor|null>>
    readonly northFarEndStageMaximumInclusiveZMm:number|null
    readonly northFaultReceiverStageReferenceZMm:number|null
    readonly northAuthoredCutInvertZMm:null
    readonly maximumAssignedFlowLps:number
    readonly pairs:readonly string[]
    readonly componentRule:string
    readonly cutRule:string
    readonly endpointErrorMm:number
    readonly crossingRule:string
  }
  readonly routes:Readonly<Partial<Record<SiteRouteId,{
    readonly terminalBodyId:string
    readonly surchargeDomainIds:readonly string[]
    readonly physicalComponentIds:readonly string[]
    readonly hydraulicBodyIds:readonly string[]
    readonly segments:readonly SiteSegment[]
    readonly minimumRatedCapacityLps:number|null
    readonly minimumNonspillReserveMm:number|null
    readonly cutDropReserveMm:number|null
    readonly cutDepthReserveMm:number|null
  }>>>
  readonly pairs:readonly {
    readonly routes:readonly [SiteRouteId,SiteRouteId]
    readonly saddleReserveMm:number|null
    readonly minimumOccupiedPlanSeparationMm:number|null
    readonly lowestSurfaceSaddleRequiredStrictlyAboveZMm:number|null
  }[]
  readonly failures:readonly string[]
  readonly holds:readonly string[]
  readonly wholeRouteAdmission:'withheld'
  readonly physicalHolds:readonly string[]
}
interface OccupiedOpenEntry {
  readonly id:string
  readonly wall:string
  readonly centreMm:number
  readonly rawWidthMm:number
  readonly finishedWidthMm:number|null
  readonly jambFinishEachMm:number|null
  readonly authoredSillZMm:number|null
}
interface HarmEntry {
  readonly id:string
  readonly connection:'connected'|'isolated'|'unbound'
  readonly thresholdZMm:number|null
  readonly equivalentWitnessStageAtEntryLowerZMm:number|null
  readonly additionalAllowanceMm:number|null
  readonly adverseEquivalentZMm:number|null
  readonly reserveMm:number|null
  readonly hydraulicPathId:string|null
}
interface FirstHarm {
  readonly status:'withheld'|'rejected'|'within-declared-entry-envelope'
  readonly requirements:{
    readonly sourceOpeningInventory:readonly OccupiedOpenEntry[]|null
    readonly actualServicePortal:(OccupiedOpenEntry & {readonly planeXMm:number;readonly rawYMm:Pair;readonly finishedYMm:Pair|null;readonly walkingDeckZMm:number|null})|null
    readonly adverseWitnessMarkUpperZMm:number|null
    readonly ordering:string
    readonly additionalRequired:string
  }
  readonly firstKnownConnected:HarmEntry|null
  readonly firstConnected:HarmEntry|null
  readonly openings:readonly HarmEntry[]
  readonly failures:readonly string[]
  readonly holds:readonly string[]
}
export interface EastGroundTerritoriesResult {
  readonly schema:'rwt-east-ground-territories-result/1'
  readonly status:'rejected'|'withheld'
  readonly comparisonStatus?:'rejected'|'withheld'|'within-declared-local-geometry-and-screens'
  readonly hydraulics:BoundHydraulics|null
  readonly local:BoundLocal|null
  readonly survey:Survey|null
  readonly topology?:SiteTopology
  readonly firstHarm?:FirstHarm
  readonly siteAvailability?:{readonly high:'zero';readonly low:'zero'}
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
  readonly receiving?:unknown
  readonly had?:unknown
  readonly witnessSource?:unknown
}):EastGroundTerritoriesResult
