import {readFileSync} from 'node:fs'
import {prepareCurrentDesignCompile} from '../../../../compiler/reference-house/current-design/compile.js'
import {readGeorgianDesignSnapshot} from '../../../../compiler/reference-house/current-design/georgian-source.js'
const c=prepareCurrentDesignCompile(readGeorgianDesignSnapshot())
const q=await c.readSteelPrecastCase()
const prior=JSON.parse(readFileSync(new URL('../../../str/studies/steel-precast-rear-endplate.json',import.meta.url),'utf8'))
const result=await c.steelPrecastCase({...q.comparison,settings:{...prior.settings,caseId:'independent-3575-clear-3100',firstFflMm:3575,groundCeilingMm:3100}})
console.log(JSON.stringify(result,null,2))
