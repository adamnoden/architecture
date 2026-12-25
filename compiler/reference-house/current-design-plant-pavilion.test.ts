import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { applyDesignEdit, beginDesignEdit, editBase, loadDesignDraft, replayDesignEdit, saveDesignDraft, type EditorState } from './current-design/edit.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { currentAnalysisOutput, runRevisionAnalysis } from './current-design/revision-analysis.js'
import { resolveCurrentDesign } from './current-design/resolve.js'
import { currentPlantPavilionOutput, plantPavilionTicket } from './current-design/plant-pavilion.js'

const design = readGeorgianDesignSnapshot()
const compiler = prepareCurrentDesignCompile(design)
const initial = beginDesignEdit(design, 'plant', 'SPECIMEN-PLANT')
const saved = (state: EditorState) => JSON.parse(saveDesignDraft(state))
const compare = async (state: EditorState) => compiler.plantPavilion(await compiler.readPlantPavilionCase(saved(state)))
function resize(widthMm: number) {
  const result = applyDesignEdit(initial, { schema: 'current-design-edit/1', units: 'mm', base: editBase(initial),
    operations: [{ kind: 'resize-opening', level: 'GROUND', openingId: 'GROUND/plant-replacement',
      hostWallId: 'GROUND/outer-east', widthMm }] }, [])
  assert.equal(result.status, 'applied')
  return result.state
}
function cli(mode: string, input: unknown) {
  return execFileSync(process.execPath, ['--import','tsx','scripts/compile-current-design.ts',mode,'-'],
    { encoding: 'utf8', input: JSON.stringify(input), stdio: 'pipe' })
}

test('fixed four-port axes follow the saved opening through Undo, Redo and cold load', async () => {
  const original = await compare(initial)
  assert.deepEqual(original.rawY, [3900,5300])
  assert.deepEqual(original.sleeveMargins, [370,370])
  const state = resize(1200)
  const trial = await compare(state)
  assert.equal(trial.status, 'RAW_GEOMETRY_ONLY')
  assert.deepEqual(trial.rawY, [4000,5200])
  assert.deepEqual(trial.centreMargins, [325,325])
  assert.deepEqual(trial.sleeveMargins, [270,270])
  assert.equal(trial.cargoSurplus, 200)
  assert.equal(trial.siblingMargin, 30)
  assert.equal(trial.fittedClearance, null)
  assert.equal(trial.physicalAcceptance, false)
  assert.deepEqual(trial.projection, original.projection)
  assert.deepEqual(trial.projection?.map(p => p.y), [4335,4495,4705,4865])
  assert.notEqual(original.caseDigest, trial.caseDigest)
  const undo = replayDesignEdit(state, editBase(state), 'undo', [])
  assert.equal(undo.status, 'applied')
  assert.deepEqual(await compare(undo.state), original)
  const redo = replayDesignEdit(undo.state, editBase(undo.state), 'redo', [])
  assert.equal(redo.status, 'applied')
  assert.deepEqual(await compare(redo.state), trial)
  assert.deepEqual(await compare(loadDesignDraft(saveDesignDraft(state), 'loaded')), trial)
})

test('ordinary CLI authors and compiles identical saved data, including withheld output', async () => {
  for (const width of [1200,600]) {
    const state = resize(width)
    const comparison = await compiler.readPlantPavilionCase(saved(state))
    assert.deepEqual(JSON.parse(cli('--read-plant-pavilion', {schema:'ccr-plant-pavilion-author/1', design, draft:saved(state)})), comparison)
    const result = await compiler.plantPavilion(comparison)
    assert.equal(cli('--plant-pavilion', {schema:'ccr-plant-pavilion-request/1', design, comparison}), JSON.stringify(result)+'\n')
    if (width === 600) {
      assert.deepEqual(result.sleeveMargins, [-30,-30])
      assert.equal(result.cargoSurplus, -400)
      assert.equal(result.status, 'WITHHELD')
      assert.equal(result.projection, null)
    }
  }
})

test('cargo controls before sleeve overlap and a stale successful reply cannot reinstate a projection', async () => {
  assert.equal((await compare(resize(1000))).status, 'RAW_GEOMETRY_ONLY')
  const narrow = await compare(resize(999))
  assert.equal(narrow.cargoSurplus, -1)
  assert.equal(narrow.projection, null)
  const current = resize(1200), next = resize(600)
  const active = await compiler.readPlantPavilionCase(saved(current))
  const ticket = plantPavilionTicket(current, active)
  const reply = await runRevisionAnalysis(current, ticket, new AbortController().signal, async draft =>
    compiler.plantPavilion(await compiler.readPlantPavilionCase({schema:'current-design-draft/1', design:draft})))
  const resolved = resolveCurrentDesign(design)
  const projected = currentPlantPavilionOutput(resolved,current,active,reply)
  assert.ok(projected?.projection)
  assert.equal(currentPlantPavilionOutput(resolved,current,null,reply), undefined)
  assert.equal(currentAnalysisOutput(current,ticket,reply)?.caseDigest, ticket.requestId)
  const altered = structuredClone(active)
  altered.aperture.settingEach++
  assert.equal(currentPlantPavilionOutput(resolved,current,altered,reply), undefined)
  assert.throws(() => plantPavilionTicket(next,active), /not active/)
  assert.equal(currentAnalysisOutput(next,ticket,reply), undefined)
  const narrowed = await compiler.readPlantPavilionCase(saved(next))
  const fresh = plantPavilionTicket(next,narrowed)
  const signal = new AbortController().signal
  const cached = await runRevisionAnalysis(next,fresh,signal,()=>projected)
  assert.equal(currentAnalysisOutput(next,fresh,cached), projected)
  assert.equal(currentPlantPavilionOutput(resolved,next,narrowed,cached), undefined)
  const actual = await runRevisionAnalysis(next,fresh,signal,()=>compiler.plantPavilion(narrowed))
  const withheld = currentPlantPavilionOutput(resolved,next,narrowed,actual)
  assert.equal(withheld?.status, 'WITHHELD')
  assert.equal(withheld?.projection, null)
  const forged = await runRevisionAnalysis(next,fresh,signal,()=>({...withheld!,projection:projected.projection}))
  assert.equal(currentPlantPavilionOutput(resolved,next,narrowed,forged), undefined)
  assert.equal(currentAnalysisOutput(current,null,reply), undefined)
})

test('wrong source, settings, inactive payload, forged output, rehosting, movement and co-edits fail closed', async () => {
  const valid = await compiler.readPlantPavilionCase(saved(resize(1200)))
  for (const key of Object.keys(valid.sources)) {
    await assert.rejects(compiler.plantPavilion({...valid, sources:{...valid.sources,[key]:'0'.repeat(64)}}), /Stale/)
  }
  for (const change of [{settingEach:0},{sleeveDiameter:NaN},{centresY:[4336,4495,4705,4865]},
    {centresY:[4280,4440,4600,4760,4920]}, {hostWallId:'GROUND/outer-west'}]) {
    await assert.rejects(compiler.plantPavilion({...valid, aperture:{...valid.aperture,...change}}))
  }
  for (const change of [{aperture:null},{method:'old'},{projection:[]},{draft:null}])
    await assert.rejects(compiler.plantPavilion({...valid,...change}))
  for (const change of [{widthMm:Infinity},{centreMm:4601},{hostWallId:'GROUND/outer-west'},{id:'GROUND/other'}]) {
    const draft = saved(resize(1200))
    Object.assign(draft.design.storeys.GROUND.openings.find((o:{id:string})=>o.id==='GROUND/plant-replacement'),change)
    await assert.rejects(compiler.plantPavilion({...valid,draft}))
  }
  const draft = saved(resize(1200))
  draft.design.storeys.GROUND.openings.find((o:{id:string})=>o.id==='GROUND/plant-door').widthMm -= 10
  await assert.rejects(compiler.plantPavilion({...valid,draft}), /Only the Plant door width/)
  assert.throws(()=>cli('--plant-pavilion',{schema:'ccr-plant-pavilion-request/1', design, comparison:{...valid,aperture:null}}))
})

test('archived five-port result remains separate from the active four-port side calculation', () => {
  function historical(suffix:string, pin:string) {
    const bytes=readFileSync(new URL('../../project/ccr/studies/plant-pavilion-1858'+suffix+'.json',import.meta.url))
    assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),pin)
    return JSON.parse(bytes.toString())
  }
  const {transom:t}=historical('', '25aa46ccb7bfdf8d7190b9f34fa1517680a54890')
  const old=historical('-result','d6ca7a04d48c4ea9036e3eb20ced4c199efb16ec')
  assert.equal(old.transom.sideReserve,315)
  assert.deepEqual([1400,1200,600].map(w=>w/2-Math.max(...t.centresY.map((y:number)=>Math.abs(y-4600)))-t.settingEach-t.sleeveDiameter/2),[315,215,-85])
})
