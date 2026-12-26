import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
test('dimensioned reversible section deterministically replays exact source receipts and preserves rejected/held distinctions',()=>{
  const source=new URL('court-east-reversible-development-section.mjs',import.meta.url)
  execFileSync(process.execPath,[fileURLToPath(source),'--check'],{stdio:'pipe'})
  const svg=readFileSync(new URL('court-east-reversible-development-section.svg',import.meta.url),'utf8')
  for(const label of ['width="420mm" height="297mm"','true cut Y8082.5','56×56×7 underside collar','Free stem 3064.6 mm','Z2750–3470','Ø28 stepped trial rejected','−0.25 mm after added key play','Ø25: +1.25 mm outer budget only','Shaft length 235 → 245 adverse','Cap length remains 446 adverse','base / continuation UNKNOWN','Not safe resistance'])assert(svg.includes(label),label)
})
