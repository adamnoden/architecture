import type { DesignSnapshot } from './snapshot.js'

/** Nominal reservation arithmetic, not a ceiling, stair or installed section check. */
export function inspectNominalGeometry(design: DesignSnapshot) {
  const id = design.assemblyRefs['intermediate-floor']
  const floor = design.assemblies.find(item => item.id === id)!
  const nominalClearHeightMm = design.storeys.FIRST.elevationMm - design.storeys.GROUND.elevationMm - floor.depthMm
  const diagnostics = nominalClearHeightMm <= 0 ? [{
    code: 'floor-reservation-consumes-storey' as const, severity: 'error' as const,
    input: { objectId: id, field: 'depthMm' as const }, nominalClearHeightMm,
    message: 'Intermediate floor reservation leaves zero or negative nominal ground-storey clear height',
  }] : []
  return { nominalClearHeightMm, diagnostics } as const
}
