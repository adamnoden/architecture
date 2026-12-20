import { readFileSync } from 'node:fs'
import { compileCandidatePlanRequirements } from '../../../../compiler/reference-house/current-design/plan-requirements.js'
import { createNorthCorridorCandidate } from './source.js'
import { readNorthCorridorRequirements } from './requirements.js'

const [designPath, ...extra] = process.argv.slice(2)
if (extra.length) throw new Error('Usage: requirements-proof.ts [candidate-snapshot.json|-]')

const design: unknown = designPath ? JSON.parse(readFileSync(designPath === '-' ? 0 : designPath, 'utf8')) : createNorthCorridorCandidate()
const { plan: _scene, ...proof } = await compileCandidatePlanRequirements(design, readNorthCorridorRequirements())
process.stdout.write(JSON.stringify(proof, null, 2) + '\n')
if (proof.state === 'withheld') process.exitCode = 1
