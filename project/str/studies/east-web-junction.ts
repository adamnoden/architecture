import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { webJunctionGeometry, webJunctionInPlaneDemand, type WebJunctionChoice } from './east-web-junction-kernel.js'
import { renderWebJunction } from './east-web-junction-view.js'

/** Exploratory fabrication driver, not an active saved-house connection or a substitute for its coupled solve. */
export async function readEastWebJunctionStudy(overrides: Partial<WebJunctionChoice> = {}) {
  const c = prepareCurrentDesignCompile(readGeorgianDesignSnapshot()), q = await c.readSteelPrecastCase()
  const current = await c.steelPrecastCase({ ...q.comparison,
    settings: { ...q.comparison.settings, serviceSpineSupport: 'masonry-ns-east-split' } })
  const primary = current.beams.find(b => b.id === 'service-spine-bridge')!
  const cap = current.precastFloor.topology.supports.find(p => p.id === 'plant-intermediate-cap')!
  const core = current.geometry.floorSupportWalls.find(w => w.id === 'service-spine')!
  if (!primary || !cap || !core || cap.axis !== 'y' || cap.openingsMm.length !== 1) throw new Error('Current selected east junction source missing')
  const choice = { ...JSON.parse(readFileSync(new URL('east-web-junction-inputs.json', import.meta.url), 'utf8')), ...overrides }
  const geometry = webJunctionGeometry({ primary: current.settings.sections.floor, secondary: current.settings.sections.portal,
    primaryAxisXMm: primary.a[0], secondaryAxisYMm: cap.atMm, bearingTopMm: current.section.topBearingSteelTopMm,
    primaryPhysicalCutsYMm: [primary.a[1], primary.b[1]], primaryOpeningYMm: current.masonryServiceSpine!.geometry.doorYMm as [number, number],
    primaryMasonryExtentYMm: [Math.min(core.a[1], core.b[1]), Math.max(core.a[1], core.b[1])],
    serviceCoreEastFaceXMm: core.core[1], secondaryEastCutXMm: cap.extentMm[1], yieldMpa: current.settings.steelYieldMpa,
    shearModulusMpa: current.settings.stability.shearModulusMpa }, choice)
  const branch = current.transverseCapBoundary!, oldBridge = current.beams.find(b => b.id === 'plant-intermediate-bridge')!
  const references = branch.erection.cases.map((v, index) => ({ id: `old-UC-erection-reference-${index}`,
    basis: 'Entire scoped old-cap torque allocated to this joint as a demand reference; new coupled receiver forces are not derived here.',
    result: webJunctionInPlaneDemand(geometry, { fyKn: 0, fzKn: 0, mxKnm: v.torqueKnm }) }))
  references.push({ id: 'old-UC-gravity-shear-reference',
    basis: 'Old finite-bridge left reaction, not the force in the new web connection; new spans/receivers and three-dimensional redistribution remain to solve.',
    result: webJunctionInPlaneDemand(geometry, { fyKn: 0,
      fzKn: -(current.settings.permanentFactor * oldBridge.permanent.reactionsKn[0]
        + current.settings.variableFactor * oldBridge.variable.reactionsKn[0]), mxKnm: 0 }) })
  const digest = (name: string) => createHash('sha256').update(readFileSync(new URL(name, import.meta.url))).digest('hex')
  return { schema: 'str-east-web-junction-study/1' as const,
    question: 'Can a shallower, one-top-cope rolled secondary and bearing/slip seat be drawn without moving the actual rooms or inventing gross-section notch capacity?',
    geometry, references,
    source: { currentSteelCase: current.source, authoredChoiceSha256: digest('east-web-junction-inputs.json'),
      methodSha256: digest('east-web-junction-kernel.ts'), driverSha256: digest('east-web-junction.ts'), displaySha256: digest('east-web-junction-view.ts') },
    currentFloorWasRecompiledForNewSeat: false as const, coupledConnectionForcesDerived: false as const,
    activeSavedHouseDependency: false as const, constructionAcceptance: false as const,
    remaining: ['Recompute the new 320 mm/70 mm seat in the shared floor path, then integrate this choice into the saved steel stage before adoption.',
      'Solve actual primary/secondary forces, torsion/warping, joint stiffness, bolt slip and finite masonry contacts, including construction sequence and head/body setting.',
      'Check actual notch transition, combined section/weld/plate/bolt/prying and primary-web resistance; in-plane bolt balance is not connection approval.',
      'Select real prepared faying faces/preloading system and real tool, then join fire protection, access, bearings and lifting.'] }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await readEastWebJunctionStudy(), text = JSON.stringify(result, null, 2) + '\n'
  for (const [name, content] of [['east-web-junction.json', text], ['east-web-junction.svg', renderWebJunction(result.geometry)]]) {
    const target = new URL(name, import.meta.url)
    if (process.argv.includes('--check')) {
      if (readFileSync(target, 'utf8') !== content) throw new Error(`STALE ${name}`)
    } else writeFileSync(target, content)
  }
  console.log('East web-junction geometry and explicitly unjoined action references reproduce')
}
