import type { DrawingSceneV2 } from '../../../compiler/publication-drawing-v2/model.js'

type XYZ = readonly [number, number, number]
interface ObservationDrawingInput {
  readonly status?: string
  readonly optical?: { readonly status: string; readonly minimumEyeHeightMm?: number; readonly rays?: readonly {readonly index:number;readonly targetIndex?:number;readonly eyeXYZMm:XYZ;readonly targetXYZMm:XYZ}[] }
  readonly warning?: {readonly hypotheticalThreshold?: {readonly zMm:number; readonly status:string}|null; readonly declaredLocalNormalWaterComparison?: {readonly maximumWaterZMm:number|null;readonly reserveMm:number|null}}
  readonly endpointEnergy?: {readonly rows:readonly {readonly flowLps:number;readonly clearWidthMm:number;readonly requiredHead:number;readonly endpointScreenHeadMarginMm:number}[]}|null
  readonly geometry: {
    readonly sectionXMm: number
    readonly targetXYZMm: XYZ | null
    readonly targetSegmentXYZMm?: readonly [XYZ,XYZ]|null
    readonly observerFeetXYZMm: XYZ | null
    readonly observerEyeXYZMm: XYZ | null
    readonly approachPathXYZMm: readonly XYZ[]
    readonly clearWidthMm: number
    readonly bodyHeightMm: number
    readonly toleranceMm: number
    readonly eyeHeightToleranceMm?: number
    readonly eyePlanToleranceMm?: number
    readonly highApronClearYMm?: readonly [number, number]|null
    readonly settledBoundary?: {readonly planeX:number;readonly bedZ:number;readonly maximumWaterZ:number}|null
    readonly solids: readonly { readonly id: string; readonly boxXYZSizeMm: readonly [number, number, number, number, number, number] }[]
    readonly wetTerritories: readonly { readonly id: string; readonly boxXYSizeMm: readonly [number, number, number, number] }[]
    readonly serviceTerritories: readonly { readonly id: string; readonly boxXYSizeMm: readonly [number, number, number, number] }[]
    readonly supportTerritories: readonly { readonly id: string; readonly boxXYSizeMm: readonly [number, number, number, number] }[]
  }
}
export function receivingObservationDrawings(result: ObservationDrawingInput): { section: DrawingSceneV2; plan: DrawingSceneV2 }
export function receivingFailureLongitudinalDrawing(observation: ObservationDrawingInput, schedule: {
  readonly basin: readonly number[]
  readonly start: number
  readonly end: number
  readonly bed: number
  readonly endBed: number
  readonly crest: number
  readonly tail: number
  readonly high: readonly number[]
  readonly flows: readonly { readonly flowLps: number; readonly faultWater: number; readonly low: readonly { readonly requiredHead: number }[] }[]
}, continuationProfile: {readonly xZMouth: readonly number[]; readonly xZEnd: readonly number[]; readonly xZPoints?: readonly (readonly number[])[]}|null): DrawingSceneV2

export interface KnownGroundInterfaceDrawingInput {
  readonly sources?:Readonly<Record<string,{readonly path:string;readonly gitBlob:string}>>
  readonly sectionYMm: number
  readonly interfaces: readonly {readonly id:string;readonly kind:string;readonly pointXYZMm?:XYZ|null}[]
  readonly catchDrain: {readonly inletId:string;readonly outletId:string;readonly pipeODMm:number;readonly pipeWallMm:number}
  readonly chuteProfile: {readonly centreYMm:number;readonly bedXZMm:readonly (readonly [number,number])[];readonly waterClearMm:number}
  readonly basin: {
    readonly boundsXYWHMm:readonly [number,number,number,number]
    readonly bedZMm:number
    readonly declaredFaultWaterZMm:number
    readonly highCrest:{readonly planeX:number;readonly clearYMm:readonly [number,number];readonly crestZMm:number}
    readonly nonSpillBoundaries:readonly {readonly id:string;readonly fromXY:readonly [number,number];readonly toXY:readonly [number,number];readonly crestZMm:number|null}[]
  }
  readonly catchReceivingRequirement:{readonly maximumWaterZMm:number}
  readonly ifSharedPool:{readonly comparisons:readonly {readonly id:string;readonly flowLps?:number|null;readonly waterZMm:number;readonly nominalMarginMm:number}[]}
  readonly escalation:{readonly orderedGroups:readonly {readonly zMm:number;readonly interfaceIds:readonly string[]}[]}
  readonly catchEnvelope?:{readonly invertLineXYZMm:readonly XYZ[];readonly outerBottomLineXYZMm:readonly XYZ[];readonly outerCrownLineXYZMm:readonly XYZ[];readonly innerBottomLineXYZMm:readonly XYZ[];readonly innerCrownLineXYZMm:readonly XYZ[]}|null
  readonly pipeChuteConflict?:{readonly status:string;readonly contacts:readonly {readonly kind:string;readonly pointXYZMm:XYZ}[];readonly wallIntervals:readonly {readonly wall:string;readonly fromXYZMm:XYZ;readonly toXYZMm:XYZ}[]}|null
  readonly rimCrossings?:readonly {readonly boundaryId:string;readonly pointXYZMm:XYZ;readonly nominalBarrelBottomReserveMm:number|null;readonly nominalSupportReserveMm:number|null}[]
}
export function receivingKnownGroundInterfaceDrawing(known:KnownGroundInterfaceDrawingInput):DrawingSceneV2
