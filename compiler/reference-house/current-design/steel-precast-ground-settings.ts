/** Reference-grid rigidity only; no selected concrete, reinforcement, soil or pile resistance. */
export interface SteelGroundCutSettings {
  readonly schema: 'str-steel-ground-cut-settings/1'
  readonly gridLaw: { readonly mode: 'authored-linear-comparison'; readonly elasticModulusMPa: number;
    readonly poissonRatio: number; readonly flexuralFactor: number; readonly torsionFactor: number; readonly shearAreaFactor: number }
}
export function admitSteelGroundCutSettings(value: unknown): SteelGroundCutSettings | null {
  if (value === null) return null
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Explicit ground-cut settings or null required')
  const v = value as SteelGroundCutSettings
  if (Object.keys(v).sort().join(',') !== 'gridLaw,schema' || v.schema !== 'str-steel-ground-cut-settings/1'
    || !v.gridLaw || Object.keys(v.gridLaw).sort().join(',') !== 'elasticModulusMPa,flexuralFactor,mode,poissonRatio,shearAreaFactor,torsionFactor'
    || v.gridLaw.mode !== 'authored-linear-comparison'
    || ![v.gridLaw.elasticModulusMPa, v.gridLaw.poissonRatio, v.gridLaw.flexuralFactor, v.gridLaw.torsionFactor, v.gridLaw.shearAreaFactor].every(Number.isFinite)
    || v.gridLaw.elasticModulusMPa <= 0 || v.gridLaw.poissonRatio < 0 || v.gridLaw.poissonRatio >= .5
    || [v.gridLaw.flexuralFactor, v.gridLaw.torsionFactor, v.gridLaw.shearAreaFactor].some(n => n <= 0 || n > 1)) throw new TypeError('Unsupported authored reference-grid rigidity')
  return structuredClone(v)
}
