import { resolve } from 'node:path'
import { checkDrawingFamily,writeDrawingFamily } from './receipt.js'
const mode=process.argv[2]==='--check'?'check':'write'
const out=resolve(mode==='check'?process.argv[3]??'architectural-datum-output':process.argv[2]??'architectural-datum-output')
const receipt=mode==='check'?checkDrawingFamily(out):writeDrawingFamily(out)
console.log(receipt.sourceDigest,receipt.nativePlanDigest,receipt.digest)
