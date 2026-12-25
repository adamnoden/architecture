type Pair = readonly [number,number]
type Plan = readonly [number,number,number,number]
type XYZ = readonly [number,number,number]
type NullableZPoint = readonly [number,number,number|null]
type Rectangle = readonly [Pair,Pair]
type Box = readonly [number,number,number,number,number,number]
interface Mouth {
  readonly xMm:number
  readonly yRangeMm:Pair
  readonly freeDischargeStageUpperExclusiveZMm?: number|null
}
interface BayGeometry {
  hatchPlanMm:Plan
  stanceXYZMm:XYZ
  restPlanMm:Plan
  coverParkedPlanMm:Plan
  coverSweepBoxMm:Box
  debrisLiftPathXYZMm:readonly NullableZPoint[]
  debrisEnvelopeMm:XYZ
}
interface ClearingAssessment {
  clearHatchMm:Rectangle
  extractionClearMm:number
  restClearMm:number
  handReachMm:number
  toolReachMm:number|null
  workPathBoundsMm:Rectangle
  transferPathBoundsMm:readonly Rectangle[]
  guardClearMm:number
  coverSweepBoxMm:Box
  coverHandling:string
  debrisHandling:string
}
interface AccessGeometry {
  eyeBoxXYZMm:readonly XYZ[]
  targetBoxMm:Box
  guardPlaneXMm:number
  guardOpening:{thicknessMm:number,yRangeMm:Pair,zRangeMm:Pair,clearProtectedSightPanel:boolean}
  coverOpening:{thicknessMm:number,xRangeMm:Pair,yRangeMm:Pair,clearProtectedSightPanel:boolean}
  deckPlanMm:Plan
  deckTopZMm:number
  deckBottomZMm:number
  lowerLandingPlanMm:Plan
  stairPlanMm:Plan
  stairStartZMm:number
  stairRisesMm:number
  stairRiserCount:number
  stairGoingMm:number
  bypassPlanMm:Plan
  bays:{high:BayGeometry,low:BayGeometry}
  pavilionHouseInterfaceNorthYMm:number|null
}
interface Sight {
  status:'occluded'|'declared-geometric-fan-clear'
  guardFanYZMm:Rectangle|null
  coverFanXYMm:Rectangle|null
  guardReserveMm:number|null
  coverReserveMm:number|null
  occludingSolidIds:string[]
}
interface Witness {
  normalReserveMm:number|null
  faultReserveMm:number
  localBedZMm:number
  adverseMarkRangeZMm:Pair
  scope:string
}
interface Dry {
  reserveMm:number|null
  minimumStandingZMm:number
  floodStageZMm:number|null
  allowanceMm:number|null
  deckHighStageUndersideReserveMm:number
  bypassWidthMm:number
  localLinerSeparationMm:number|null
  localLinerCrestHeadroomMm:number|null
}
interface SurveyEnvelope {
  normalWitnessStageUpperExclusiveZMm:number
  floodStageUpperExclusiveZMm:number|null
  firstHarmEquivalentWitnessStageLowerExclusiveZMm:number|null
  inequalities:string[]
  reserves:{normalWitnessMm:number|null,dryFloodMm:number|null,firstHarmMm:number|null,onwardDryMm:number|null}
  physicalReviewRequired:true
}
interface Pavilion {
  northInterfaceYMm:number|null
  staffDeckSouthYMm:number
  interfaceBandSeparationMm:number|null
  externalPedestrianRoute:string
}
export function assessEastGroundTerritoryAccess(input:{
  source:unknown
  observation:unknown
  warning:unknown
  mouths:{high:Mouth,low:Mouth}|null
  highStageLimitsExclusiveZMm:Pair|null
  lowTerminalBedZMm?:number|null
  highTerminalBedZMm?:number|null
  had?:unknown
  localTerritories?:unknown
}):{
  status:'within-declared-comparison'|'rejected'|'withheld'
  failures:string[]
  holds:string[]
  geometry:AccessGeometry|null
  sight:Sight|null
  witness:Witness|null
  dry:Dry|null
  clearing:{high:ClearingAssessment,low:ClearingAssessment}|null
  pavilion:Pavilion|null
  surveyEnvelope?:SurveyEnvelope
  warningBeforeHarm:'withheld'
  dryEscape:'withheld'
}
