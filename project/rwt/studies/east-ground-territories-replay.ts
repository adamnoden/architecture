/** Fresh saved-document replay; historical replay commands remain untouched. */
import { pathToFileURL } from 'node:url'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { compileEngineeringDocument, readSteelPrecastDocument } from '../../../compiler/reference-house/current-design/engineering-document.js'
import { readEastGroundWarningSource } from '../../../compiler/reference-house/current-design/east-ground-receiving.js'
import { resolveCurrentDesign } from '../../../compiler/reference-house/current-design/resolve.js'

type Failure = 'none' | 'low-blocked' | 'high-blocked' | 'shared-obstruction'
export async function independentTerritoryDocument(failure: Failure = 'none') {
  const document = readSteelPrecastDocument(readGeorgianDesignSnapshot())
  const { receiving } = await prepareCurrentDesignCompile(document.design).readEastGroundReceivingCase()
  const { sourceDigest } = readEastGroundWarningSource(resolveCurrentDesign(document.design))
  return { ...document, stages: { eastGroundReceiving: {
    farEndWaterLevelMm: receiving.farEndWaterLevelMm,
    containment: { ...receiving.containment, warning: {
      configuration: 'flush-independent-break', independentTerritories: true,
      // Called-high-stage envelope, not observed site levels; normal high is standby-dry.
      chamberWaterZMm: -1663, downstreamWaterZMm: failure === 'shared-obstruction' ? -1739 : -1800,
      downstreamFailure: failure, sourceDigest,
    } },
  } } } as const
}
export async function compileIndependentTerritory(failure: Failure = 'none') {
  const saved = await independentTerritoryDocument(failure)
  const result = await compileEngineeringDocument(JSON.parse(JSON.stringify(saved)))
  const warning = result.engineering.eastGroundReceiving?.warning
  if (!warning?.territoryComparison || !warning.territoryAccess) throw new Error('Missing real saved territory result')
  return warning
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [name = 'none', mode] = process.argv.slice(2)
  if (!['none', 'low-blocked', 'high-blocked', 'shared-obstruction'].includes(name) || (mode !== undefined && mode !== '--summary')) throw new Error('Usage: east-ground-territories-replay.ts [none|low-blocked|high-blocked|shared-obstruction] [--summary]')
  const failure = name as Failure
  if (mode === '--summary') {
    const { source, status, territoryComparison, territoryAccess, downstream } = await compileIndependentTerritory(failure)
    process.stdout.write(JSON.stringify({ source, status, territoryComparison, territoryAccess, downstream }, null, 2) + '\n')
  } else process.stdout.write(JSON.stringify(await independentTerritoryDocument(failure), null, 2) + '\n')
}
