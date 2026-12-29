import {readFileSync} from 'node:fs'
import {verifyIdentityParity} from './native-identity-reporter.mjs'

const partition = JSON.parse(readFileSync(new URL('./files.json',import.meta.url)))
const roles = Object.entries(partition).map(([id,files])=>({id,files}))
const oracleFiles = Object.values(partition).flat().sort()
// Protected #1916 spec. Top level counts unindented terminal labels including suites.
const ordinarySummary = {tests:1185,passed:1180,failed:0,cancelled:0,skipped:5,todo:0,topLevel:1062,suites:20}
const [oracle,...parts] = JSON.parse(readFileSync(0,'utf8'))
console.log(JSON.stringify(verifyIdentityParity({oracleFiles,definitions:oracleFiles,ordinarySummary,roles},oracle,parts)))
