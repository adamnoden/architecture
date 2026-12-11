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
