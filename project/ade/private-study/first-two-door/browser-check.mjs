import assert from 'node:assert/strict'

// Exercise the real server with a fresh Puppeteer page. No fixture responses.
export async function check(page, origin) {
  assert.match(origin, /^http:\/\/127\.0\.0\.1:[0-9]+$/)
  const wait = async () => {
    await page.waitForFunction(() => window.sample != null)
    return page.evaluate(() => window.visibleProof)
  }
  const edit = async (key, value) => {
    assert.ok(await page.evaluate((key, value) => {
      const input = document.getElementById(key)
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
      return !window.visibleProof && !document.images.length && !document.querySelector('#joint svg')
    }, key, value))
  }
  const screen = async (c, b, w) => {
    const v = await wait()
    assert.deepEqual([v.c,v.b,v.w], [c,b,w])
    assert.ok(await page.evaluate(() =>
      document.documentElement.scrollWidth <= innerWidth &&
      document.querySelector('#count').textContent.includes('196') &&
      document.querySelector('#holdcount').textContent.includes('5') &&
      document.querySelector('#arrival-square').getAttribute('width') === '65' &&
      document.querySelector('#joint svg').getAttribute('aria-label').includes('650 × 650 mm')
    ))
    return v
  }
  for (const width of [320,375,1240]) {
    await page.setViewport({width,height:940})
    const response = await page.goto(origin)
    assert.equal(response.headers()['cache-control'], 'no-store')
    const initial = await screen(8610,3750,975)
    for (const [k,text] of [['c','8610.0'],['c','08610'],['b','375e1'],['b','375'],['b','']]) {
      await edit(k,text)
      await page.click('#presets button:last-child')
      assert.deepEqual(await page.evaluate(k => [
        document.getElementById(k).value, !!window.visibleProof, document.images.length,
        document.querySelector('#result').innerText.includes('Opening centres')
      ],k), [text,false,0,true])
      await edit(k,k==='c'?'8610':'3750')
    }
    await screen(8610,3750,1050)
    await page.click('#reset')
    assert.equal((await wait()).first,initial.first)
    await edit('b',3951); await screen(8610,3951,975)
    await edit('c',8537); const both = await screen(8537,3951,975)
    assert.match(await page.$eval('#joint', e => e.innerText),/3 of 3 arrivals out of line[\s\S]*0 of 4 crossings hit solid wall/)
    await page.click('#undo'); await screen(8610,3951,975)
    await page.click('#redo'); assert.equal((await wait()).raw,both.raw)
    await page.click('#reset'); await wait()
    await edit('c',8537); await screen(8537,3750,975)
    await edit('b',3951); const other = await screen(8537,3951,975)
    for (const key of ['raw','scene','first','ground','mat']) assert.equal(other[key],both[key])
    assert.notEqual(other.ticket,both.ticket)
    await page.click('#reset'); await wait()
    await edit('b',3349); await edit('c',8637); await edit('b',4150); await edit('c',8636)
    await page.click('#presets button:last-child')
    assert.equal((await screen(8636,4150,1050)).ground,initial.ground)
    console.log(width,'aliases withdrawn, unfinished edit retained, both orders, undo, redo and burst passed')
  }
}
