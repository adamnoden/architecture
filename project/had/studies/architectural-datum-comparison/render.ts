import { mkdirSync,writeFileSync } from 'node:fs'
import { resolve,join } from 'node:path'
import { candidate } from './source.js'
import { family } from './drawing.js'
const out=resolve(process.argv[2]??'architectural-datum-output')
mkdirSync(out,{recursive:true})
const c=candidate()
for(const s of family(c))writeFileSync(join(out,'Ovid-datum-'+s.scene.viewId+'.svg'),s.svg())
writeFileSync(join(out,'candidate.json'),JSON.stringify({...c.data,digest:c.digest,nativePlanDigest:c.compiled.source.planDigest,status:'unselected',physicalAcceptance:false},null,2)+'\n')
console.log(c.digest,c.compiled.source.planDigest)
