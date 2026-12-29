import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import puppeteer from 'puppeteer'

// Exercise the actual built site, not a second approximation of its markup.
const root = resolve(process.argv[2])
assert.ok(existsSync(resolve(root, 'index.html')), 'Build the website before browser review')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.ico': 'image/x-icon' }
const server = createServer((request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)
    if (!pathname.startsWith('/architecture/')) { response.writeHead(404).end(); return }
    let path = resolve(root, pathname.slice('/architecture/'.length))
    if (path !== root && !path.startsWith(root + sep)) { response.writeHead(404).end(); return }
    // Clean page URLs can coexist with an asset directory of the same name.
    if (!pathname.endsWith('/') && !extname(path) && existsSync(path + '.html')) path += '.html'
    else if (existsSync(path) && statSync(path).isDirectory()) path = resolve(path, 'index.html')
    if (!existsSync(path) || !statSync(path).isFile()) { response.writeHead(404).end(); return }
    response.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream' })
    response.end(readFileSync(path))
  } catch { response.writeHead(400).end() }
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const base = `http://127.0.0.1:${server.address().port}/architecture/`
import MiniSearch from 'minisearch'
import { sha } from './ordered.mjs'
import { readdirSync } from 'node:fs'

const queries = ['study','family bath','lighti','strucure','house house','FAÇADE','qzzxyyplk']
const list = '#localsearch-list [role=option] a.result'
const input = '#localsearch-input'
const errors = []
const executable = await puppeteer.executablePath()
const browser = await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-setuid-sandbox']})
try {
  const indices = readdirSync(resolve(root,'assets/chunks')).filter(x=>x.startsWith('@localSearchIndex'))
  assert.equal(indices.length,1)
  const index = 'assets/chunks/'+indices[0]
  const raw = readFileSync(resolve(root,index))
  const page = await browser.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400) errors.push(r.url())})
  page.on('requestfailed',r=>errors.push([r.url(),r.failure()?.errorText]))
  await page.setRequestInterception(true)
  page.on('request',r=>r.url().startsWith(base)||r.url().startsWith('data:') ? r.continue() : r.abort())
  await page.setViewport({width:1360,height:850})
  await page.goto(base,{waitUntil:'networkidle0'})
  async function open() {
    await page.click('#local-search button')
    await page.waitForSelector(input,{visible:true})
  }
  const fetched = page.waitForResponse(r=>r.url()===base+index)
  await open()
  assert.deepEqual(await (await fetched).buffer(),raw)
  const serialized = await page.evaluate(async url=>(await import(url)).default,base+index)
  const data = JSON.parse(serialized)
  const documents = Object.values(data.documentIds)
  assert.equal(new Set(documents).size,data.documentCount)
  assert.equal(data.documentCount,documents.length)
  assert(data.documentCount>2000 && data.nextId===data.documentCount && data.dirtCount===0)
  assert.equal(new Set(data.index.map(([term])=>term)).size,data.index.length)
  const pages = new Map()
  for(const id of Object.keys(data.documentIds)) {
    assert(data.documentIds[id].startsWith('/architecture/'))
    assert(data.storedFields[id] && data.fieldLength[id])
    const [route,anchor] = data.documentIds[id].split('#')
    const path = resolve(root,route.slice('/architecture/'.length)+(route.endsWith('/')?'index.html':'.html'))
    assert(path.startsWith(root+sep))
    if(!pages.has(path)) pages.set(path,readFileSync(path,'utf8'))
    if(anchor) assert(pages.get(path).includes('id="'+decodeURIComponent(anchor)+'"'),data.documentIds[id])
  }
  for(const [,fields] of data.index) for(const counts of Object.values(fields))
    for(const [id,count] of Object.entries(counts)) assert(data.documentIds[id] && Number.isInteger(count) && count>0)
  const machine = MiniSearch.loadJSON(serialized,{fields:['title','titles','text'],storeFields:['title','titles'],
    searchOptions:{fuzzy:0.2,prefix:true,boost:{title:4,text:2,titles:1}}})
  // Preserve the established equal-score encounter order, not a secondary ID sort.
  const bath = machine.search('family bath')
  const tied = ['/architecture/computational/g01-cases/76-dean-street#architectural-grammar-moved',
    '/architecture/computational/g01-cases/#architectural-grammar-moved'].map(id=>{
    const i=bath.findIndex(item=>item.id===id)
    assert(i>=0)
    return {id,rank:i+1,score:bath[i].score}
  })
  assert(tied[0].rank<tied[1].rank)
  assert.equal(tied[0].score,tied[1].score)
  async function search(query) {
    const hits = machine.search(query)
    const expected = hits.slice(0,16).map(p=>[p.id,[...p.titles,p.title].join(' > ')])
    assert.equal(expected.length,query===queries.at(-1)?0:16)
    await page.$eval(input,(el,q)=>{el.value=q;el.dispatchEvent(new Event('input',{bubbles:true}))},query)
    await page.waitForFunction((sel,rows)=>JSON.stringify([...document.querySelectorAll(sel)].map(
      a=>[a.getAttribute('href'),a.getAttribute('aria-label')]))===JSON.stringify(rows),{},list,expected)
    if (!expected.length) await page.waitForSelector('.no-results',{visible:true})
    const rows = await page.$$eval(list,els=>els.map(a=>[a.getAttribute('href'),a.getAttribute('aria-label')]))
    assert.deepEqual(rows,expected)
    return {query,rows,count:hits.length,ranking:sha(JSON.stringify(hits.map(p=>[p.id,p.score])))}
  }
  const results=[]
  for(const q of queries) results.push(await search(q))
  await page.click('.clear-button')
  await page.waitForFunction(sel=>document.querySelector(sel).value==='',{},input)
  await page.keyboard.press('Escape')
  await page.waitForSelector(input,{hidden:true})
  async function navigate(keyboard) {
    await open()
    const {rows}=await search('study')
    if(keyboard) {
      await page.click('.toggle-layout-button')
      await page.waitForSelector('.excerpt .vp-doc',{visible:true})
      await page.focus(input)
      await page.keyboard.press('ArrowDown')
      await page.waitForSelector('#localsearch-item-1[aria-selected=true]')
      await page.keyboard.press('Enter')
    } else await page.click(list)
    const target=rows[keyboard?1:0][0]
    await page.waitForFunction(path=>location.pathname+decodeURIComponent(location.hash)===path &&
      document.getElementById(decodeURIComponent(location.hash.slice(1))),{},target)
    await page.waitForNetworkIdle()
    return target
  }
  const keyboard=await navigate(true)
  await page.setViewport({width:410,height:820})
  const click=await navigate(false)
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({index,hash:sha(raw),documents:documents.length,terms:data.index.length,
    results,tied,keyboard,click,errors,executable,chrome:await browser.version(),binary:sha(readFileSync(executable))}))
} finally {
  await browser.close()
  server.close()
}
