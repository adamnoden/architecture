/** Local-only review bridge. No public website route, compiler changes, or persisted evidence. */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { generateKeyPairSync, sign, createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { createMixedBasis } from './mixed-draft-contract.js'
import { readProjectedDraftSource } from './projected-draft-source.js'
import { compileProjectedPlant, currentProjectedPlantOutput } from './plant-projection-native.js'

const entry = 'projected-draft.html'
const buildDir = resolve(process.argv[2] ?? '')
const requestedPort = Number(process.argv[3] ?? '0')
if (!process.argv[2] || !Number.isInteger(requestedPort) || requestedPort < 0 || requestedPort > 65535)
  throw new Error('Usage: node --import tsx projected-plant-bridge.ts EXACT_BUILD_DIR [PORT]')
const assets = readdirSync(join(buildDir,'assets'),{withFileTypes:true})
  .filter(item => item.isFile() && /^projected-draft-[A-Za-z0-9_-]+\.(?:js|css)$/.test(item.name))
  .map(item=>'assets/'+item.name)
if (assets.length !== 2 || !assets.some(path=>path.endsWith('.js')) || !assets.some(path=>path.endsWith('.css')))
  throw new Error('Expected exactly one projected JS and CSS artifact.')
const artifact = new Map([entry,...assets].map(path=>['/'+path,readFileSync(join(buildDir,path))]))
const html = artifact.get('/'+entry)!.toString('utf8')
if (!assets.every(path=>html.includes(path))) throw new Error('Projected HTML does not reference the exact assets.')
const hash = (bytes: Buffer|string) => createHash('sha256').update(bytes).digest('hex')
const source = readProjectedDraftSource()
if (![...artifact.values()].some(bytes=>bytes.includes(source.sourceRevision))) throw new Error('Projected build is stale against current selected source.')
const basis = createMixedBasis(source.design,source.sourceRevision)
const { publicKey, privateKey } = generateKeyPairSync('ec',{namedCurve:'prime256v1'})
const key = publicKey.export({format:'jwk'})
let origin = ''
const MAX_REQUEST = 2*1024*1024

function respond(res:ServerResponse, status:number, value:unknown) {
  if (res.destroyed || res.writableEnded) return
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  res.end(JSON.stringify(value))
}
function readJson(raw:string): unknown {
  let fields=0
  const parsed:unknown=JSON.parse(raw,(_key,value)=>{
    if(value && typeof value==='object' && !Array.isArray(value)) fields+=Object.keys(value).length
    return value
  })
  for(const [,colon] of raw.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?/g)) if(colon) fields--
  if(fields!==0) throw new TypeError('Projected request contains duplicate fields.')
  return parsed
}
async function requestBody(req:IncomingMessage):Promise<unknown> {
  const declared=req.headers['content-length']
  if (declared!==undefined && (!/^\d+$/.test(declared) || Number(declared)>MAX_REQUEST))
    throw new TypeError('Projected request exceeds 2 MiB.')
  let length=0
  const chunks:Buffer[]=[]
  for await (const value of req) {
    const chunk=Buffer.isBuffer(value)?value:Buffer.from(value)
    length+=chunk.length
    if(length>MAX_REQUEST) throw new TypeError('Projected request exceeds 2 MiB.')
    chunks.push(chunk)
  }
  return readJson(Buffer.concat(chunks).toString('utf8'))
}
// Single native lane; obsolete browser requests do not authorize rendering.
let pending:Promise<void>=Promise.resolve()
const server=createServer(async(req,res)=>{
  if (req.socket.remoteAddress!=='127.0.0.1' || req.headers.host!==new URL(origin).host) {
    respond(res,403,{error:'Loopback origin required.'});return
  }
  const path=req.url
  if(req.method==='GET' && path==='/private/projected-plant/key') {
    respond(res,200,key);return
  }
  if(req.method==='POST' && path==='/private/projected-plant') {
    if(req.headers.origin!==origin || (req.headers['sec-fetch-site']!==undefined && req.headers['sec-fetch-site']!=='same-origin')) {
      respond(res,403,{error:'Same-origin projected review required.'});return
    }
    if(req.headers['content-type']!=='application/json') {
      respond(res,415,{error:'Expected application/json.'});return
    }
    let body:unknown
    try { body=await requestBody(req) } catch(reason) {
      respond(res,400,{error:reason instanceof Error?reason.message:String(reason)});return
    }
    const work=async()=>{
      if(res.destroyed) return
      try {
        // Recheck source pins for every computation; never sign a cached result.
        if(readProjectedDraftSource().sourceRevision!==basis.sourceRevision) throw new TypeError('Projected source changed. Restart and rebuild the private bridge.')
        const reply=await compileProjectedPlant(body,basis)
        const verified=await currentProjectedPlantOutput(reply.request,reply,basis)
        if(!verified) throw new Error('Independent native Plant case/result verification refused.')
        if(readProjectedDraftSource().sourceRevision!==basis.sourceRevision) throw new Error('Projected source changed during native comparison.')
        const bytes=Buffer.from(JSON.stringify(verified))
        const signature=sign('sha256',bytes,{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url')
        respond(res,200,{reply:verified,signature})
      } catch(reason) {
        respond(res,422,{error:reason instanceof Error?reason.message:String(reason)})
      }
    }
    const run=pending.then(work,work)
    pending=run.then(()=>{},()=>{})
    await run
    return
  }
  if(req.method==='GET' && (path==='/' || artifact.has(path??''))) {
    const file=path==='/'?'/'+entry:path!
    res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8',
      'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'"})
    res.end(artifact.get(file));return
  }
  respond(res,404,{error:'No such private review route.'})
})
server.listen(requestedPort,'127.0.0.1',()=>{
  const address=server.address()
  if(!address || typeof address==='string') throw new Error('Loopback bind failed.')
  origin='http://127.0.0.1:'+address.port
  console.log(JSON.stringify({origin,entry:origin+'/'+entry,buildDir,sourceRevision:source.sourceRevision,
    assets:Object.fromEntries([...artifact].map(([path,bytes])=>[path,hash(bytes)]))}))
})
