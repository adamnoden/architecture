// Shared Q1 archive decoder uses the existing V1 Info-ZIP executable;
// no alternate ZIP parser or extraction of an archive-selected pathname.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,realpathSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const need=(x,m)=>{if(!x)throw Error(m)}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const MiB=1024*1024
const CORE=['core-a','core-b','core-c','core-oracle']
const RH=['rh-1','rh-2','rh-3','rh-4','rh-oracle']
const ranges={'str-1':[1,2],'str-2':[3,43],'str-3':[44,44],'str-4':[45,49],'str-5':[50,53],'str-oracle':[1,53]}
const MONO=['receipt.json','stdout.raw','stderr.raw','before.snapshot.json','after.snapshot.json','before.site.json','after.site.json']
function schema(lane,format){
  if(CORE.includes(lane)&&format==='core-receipt-json'||RH.includes(lane)&&format==='rh-q1-receipt-json')
    return {members:['receipt.json'],archiveMax:4*MiB,totalMax:8*MiB,max:()=>8*MiB}
  if(lane==='monolith'&&format==='ordinary-full-raw-zip')
    return {members:[...MONO].sort(),archiveMax:1024*MiB,totalMax:1024*MiB,max:n=>n.endsWith('.raw')?256*MiB:128*MiB}
  if(Object.hasOwn(ranges,lane)&&format==='str-raw-command-zip'){
    const [a,b]=ranges[lane],ids=Array.from({length:b-a+1},(_,i)=>String(a+i).padStart(3,'0'))
    return {members:['receipt.json',...ids.flatMap(n=>[n+'.stdout',n+'.stderr']),...(a===1?['events.ndjson']:[])].sort(),archiveMax:256*MiB,totalMax:512*MiB,max:n=>n==='receipt.json'?8*MiB:32*MiB}
  }
  throw Error('Unknown archive lane/format')
}
const safeName=/^[A-Za-z0-9_.-]+$/
const sha256=b=>createHash('sha256').update(b).digest('hex')
function text(raw){
  need(Buffer.isBuffer(raw),'Expected exact bytes from Info-ZIP')
  const s=raw.toString('utf8')
  need(Buffer.from(s,'utf8').equals(raw)&&!s.includes('\r')&&!s.includes('\0'),'Noncanonical Info-ZIP output bytes')
  return s
}
// Strict parser of the *existing Info-ZIP program's listing*, not ZIP bytes.
// Any unfamiliar platform/format refuses rather than guessing type/size. The
// actual archive provider may use a different mode field; validate real sample
// before activation and never accept an unknown regular/symlink representation.
export function validateInfoZipListing({plain,detailed,archivePath,bytesLength,lane,format,expectedMembers}){
  const spec=schema(lane,format)
  if(expectedMembers!==undefined)need(Array.isArray(expectedMembers)&&eq([...expectedMembers].sort(),spec.members),'Caller member contract differs')
  const s=text(plain)
  need(s.endsWith('\n'),'Missing complete Info-ZIP member listing')
  const names=s.slice(0,-1).split('\n')
  need(names.every(n=>safeName.test(n)&&n!=='.'&&n!=='..')&&new Set(names).size===names.length&&eq([...names].sort(),spec.members),'Unexpected ZIP entry/count/path')
  const list=text(detailed).split('\n')
  need(list.pop()===''&&list.length===names.length+3&&list[0]==='Archive:  '+archivePath,'Unexpected Info-ZIP detailed listing shape')
  const header=/^Zip file size: (\d+) bytes, number of entries: (\d+)$/.exec(list[1])
  need(header&&Number(header[1])===bytesLength&&Number(header[2])===names.length,'ZIP listing size/count mismatch')
  const sizes=new Map();let total=0,compressed=0
  for(const row of list.slice(2,-1)){
    // Linux Info-ZIP 6.00 listing: Unix regular file only. Explicit mode type,
    // nonencrypted binary/text attributes, stored/deflated methods, safe names.
    const m=/^-[rwxstST-]{9}\s+\d+\.\d+\s+unx\s+(\d+)\s+[bt]-\s+(\d+)\s+(?:stor|def[NSFX])\s+\d{2}-[A-Za-z]{3}-\d{2}\s+\d{2}:\d{2}\s+([A-Za-z0-9_.-]+)$/.exec(row)
    need(m&&names.includes(m[3])&&!sizes.has(m[3]),'Unknown/nonregular/encrypted ZIP member')
    const n=Number(m[1]),c=Number(m[2]),name=m[3]
    need(Number.isSafeInteger(n)&&n>=0&&n<=spec.max(name)&&Number.isSafeInteger(c)&&c>=0&&c<=bytesLength,'ZIP member size exceeds bound')
    if(name==='receipt.json')need(n>0,'Empty receipt')
    total+=n;compressed+=c
    need(total<=spec.totalMax&&compressed<=bytesLength,'ZIP uncompressed/compressed total exceeds bound')
    sizes.set(name,n)
  }
  need(eq([...sizes.keys()].sort(),spec.members),'ZIP detail inventory differs')
  const footer=/^(\d+) files?, (\d+) bytes uncompressed, (\d+) bytes compressed: +[-\d.]+%$/.exec(list.at(-1))
  need(footer&&Number(footer[1])===names.length&&Number(footer[2])===total&&Number(footer[3])===compressed,'ZIP detailed summary inconsistent')
  return sizes
}
export function decodeVerifiedCombinedArchive({bytes,expectedDigest,lane,format,expectedMembers}){
  const spec=schema(lane,format)
  need(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=spec.archiveMax&&typeof expectedDigest==='string'&&/^[a-f0-9]{64}$/.test(expectedDigest)&&sha256(bytes)===expectedDigest,'Artifact ZIP digest/size mismatch')
  // Preserve V1 bounded private tempfile and stdout-only exact member read;
  // no filesystem extraction. Remove environment option injection.
  const scratch=mkdtempSync(join(tmpdir(),'combined-q1-receipt-verify-'))
  try{
    need(realpathSync(scratch)===scratch,'Noncanonical ZIP scratch')
    const archivePath=join(scratch,'receipt.zip')
    writeFileSync(archivePath,bytes,{flag:'wx',mode:0o600})
    const env={...process.env,LC_ALL:'C',LANG:'C',TZ:'UTC'}
    for(const k of ['UNZIP','UNZIPOPT','ZIPINFO','ZIPINFOOPT'])delete env[k]
    const run=(args,maxBuffer,timeout=10000)=>execFileSync('unzip',args,{env,timeout,maxBuffer,encoding:'buffer',stdio:['ignore','pipe','pipe']})
    const sizes=validateInfoZipListing({plain:run(['-Z1',archivePath],1024*1024),detailed:run(['-Z','-l',archivePath],1024*1024),
      archivePath,bytesLength:bytes.length,lane,format,expectedMembers})
    // Info-ZIP -p verifies each streamed member's CRC and exits nonzero on
    // corruption. Exact names exclude shell and unzip wildcard metacharacters;
    // listing and independent size/CRC are checked before returning raw bytes.
    const entries=new Map()
    for(const name of spec.members){
      const raw=run(['-p',archivePath,name],Math.max(1,sizes.get(name)+1),30000)
      need(Buffer.isBuffer(raw)&&raw.length===sizes.get(name),'Extracted raw member length differs: '+name)
      entries.set(name,raw)
    }
    return entries
  }finally{rmSync(scratch,{recursive:true,force:true})}
}
export function decodeVerifiedCoreArchive(args){
  need(args.format==='core-receipt-json'&&CORE.includes(args.lane),'Wrong core archive role')
  return decodeVerifiedCombinedArchive(args).get('receipt.json')
}
export function decodeVerifiedRHArchive(args){
  need(args.format==='rh-q1-receipt-json'&&RH.includes(args.lane),'Wrong RH archive role')
  return decodeVerifiedCombinedArchive(args).get('receipt.json')
}
