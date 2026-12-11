import { readFileSync, writeFileSync } from 'node:fs'
import { compileEngineeringDocument } from '../../../../compiler/reference-house/current-design/engineering-document.js'
import { renderLoftPlate } from './plate.js'
import { readLoftRouteComparisons } from './source.js'

const documents = await readLoftRouteComparisons()
const [mode, key] = process.argv.slice(2)
if (mode === '--case') {
  if (!key || !Object.hasOwn(documents, key)) throw new Error(`Choose a case: ${Object.keys(documents).join(', ')}`)
  process.stdout.write(JSON.stringify(documents[key as keyof typeof documents], null, 2) + '\n')
} else {
  if (mode !== '--write' && mode !== '--check') throw new Error('Expected --write, --check, or --case NAME')
  const primary = (await compileEngineeringDocument(documents.south50Degree)).engineering.stairRoute!
  const steep = (await compileEngineeringDocument(documents.southSteep)).engineering.stairRoute!
  const raised = (await compileEngineeringDocument(documents.southRetainedPitch)).engineering.stairRoute!
  const svg = renderLoftPlate(documents.south50Degree.stages.stairRoute.case, primary, steep, raised)
  const output = new URL('./loft-route.svg', import.meta.url)
  if (mode === '--write') writeFileSync(output, svg)
  else if (readFileSync(output, 'utf8') !== svg) throw new Error('The loft route plate differs from its ordinary compile')
}
