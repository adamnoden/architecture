import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import puppeteer from 'puppeteer'

// Exercise the actual built site, not a second approximation of its markup.
const root = resolve('.vitepress/dist')
const output = resolve('node_modules/.cache/ovids-house/homepage-proof')
assert.ok(existsSync(resolve(root, 'index.html')), 'Build the website before browser review')
mkdirSync(output, { recursive: true })
const workingEditionPath = '/architecture/ovids-house.pdf'
const readPdfLink = '.home-actions ::-p-aria([name="Read the Technical Edition"][role="link"])'
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.ico': 'image/x-icon' }
const server = createServer((request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)
    if (!pathname.startsWith('/architecture/')) { response.writeHead(404).end(); return }
    // The homepage smoke runs before CI builds the PDFs. Verify the browser’s
    // request to this exact path without generating or serving a PDF here.
    if (pathname === workingEditionPath) { response.writeHead(204).end(); return }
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
const report = { buildCommit: process.env.GITHUB_SHA ?? 'local', viewports: [], bookmarks: [], errors: [] }
let browser
let page
async function clickText(selector, text) {
  const elements = await page.$$(selector)
  try {
    for (const element of elements) {
      if (await element.evaluate((e, wanted) => e.textContent.trim() === wanted, text)) {
        await element.click()
        return
      }
    }
    assert.fail(`Missing control: ${text} (${selector})`)
  } finally { await Promise.all(elements.map((element) => element.dispose())) }
}
async function expectPath(path) {
  await page.waitForFunction((expected) => location.pathname === expected, {}, `/architecture/${path}`)
  await page.waitForSelector('.vp-doc')
}
try {
  browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] })
  page = await browser.newPage()
  page.on('pageerror', (error) => report.errors.push(String(error)))
  for (const [width, height, scheme] of [[1440, 1000, 'light'], [390, 844, 'light'], [320, 740, 'light'], [768, 1024, 'light'], [1440, 1000, 'dark'], [390, 844, 'dark']]) {
    await page.setViewport({ width, height })
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }])
    const response = await page.goto(base, { waitUntil: 'networkidle0' })
    assert.equal(response.status(), 200)
    await page.evaluate(() => document.fonts.ready)
    const result = await page.evaluate(() => {
      const heading = document.querySelector('h1')
      const range = document.createRange()
      range.selectNodeContents(heading.firstChild)
      const drawing = document.querySelector('.home-drawing')
      const image = drawing.querySelector('img')
      const imageStyle = getComputedStyle(image)
      return {
        drawing: {
          children: [...drawing.children].map((e) => e.tagName),
          src: image.getAttribute('src'),
          alt: image.alt,
          background: imageStyle.backgroundColor,
          filter: imageStyle.filter
        },
        headings: document.querySelectorAll('h1').length,
        wordLines: range.getClientRects().length,
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        imageLoaded: image.complete && image.naturalWidth > 0,
        copy: document.querySelector('.vp-doc').innerText,
        actions: [...document.querySelectorAll('.home-actions a')].map((a) => ({ href: a.getAttribute('href'), height: a.getBoundingClientRect().height, bottom: a.getBoundingClientRect().bottom }))
      }
    })
    assert.equal(result.headings, 1)
    assert.equal(result.wordLines, 1, `Heading word wraps at ${width}px`)
    assert.ok(result.scrollWidth <= result.clientWidth, `Horizontal overflow at ${width}px`)
    assert.ok(result.imageLoaded)
    assert.deepEqual(result.actions.map((a) => a.href), ['/architecture/reference-house/', workingEditionPath])
    assert.equal(await page.$eval(readPdfLink, (a) => a.getAttribute('href')), workingEditionPath)
    assert.ok(result.actions.every((a) => a.height >= 44 && a.bottom <= height), `Primary links must remain usable above the fold at ${width}px`)
    assert.deepEqual(result.drawing, {
      children: ['IMG'],
      src: '/architecture/drawings/exterior-isometrics/south-east.svg',
      alt: 'South-east exterior isometric drawing of the Reference House.',
      background: 'rgba(0, 0, 0, 0)',
      filter: scheme === 'dark' ? 'invert(0.82)' : 'none'
    }, `Homepage drawing must sit on the page paper without a caption at ${width}px (${scheme})`)
    assert.equal(await page.$('.home-note'), null, 'The standalone homepage note must stay removed')
    assert.equal(await page.$('.site-build-provenance'), null, 'Build provenance belongs to the dataplate, not the reader footer')
    assert.deepEqual(await page.$$eval('.home-utility a', (links) =>
      links.map((a) => [a.textContent.trim(), a.getAttribute('href')])), [['Reading guide', '/architecture/reading-guide']])
    assert.doesNotMatch(result.copy, /Project map|Build and verification|What is authoritative|current project brief excludes flat roofs/)
    await page.screenshot({ path: resolve(output, `home-${width}-${scheme}.png`), fullPage: true })
    report.viewports.push({ width, height, scheme, ...result })
    if (scheme === 'light' && (width === 1440 || width === 320)) {
      const bookmarks = [
        ['a-house-worth-keeping', 'H1', /^Permanence/],
        ['finding-a-leak', 'P', /maintenance, repair and renewal/]
      ]
      for (const [id, tag, text] of bookmarks) {
        await page.goto(base + 'reading-guide', { waitUntil: 'domcontentloaded' })
        await page.goto(base + '#' + id, { waitUntil: 'networkidle0' })
        const arrival = await page.$eval(':target', (e) => {
          const { left, top, right, bottom } = e.getBoundingClientRect()
          const hit = document.elementFromPoint(Math.min(left + 8, right - 1), Math.min(top + 8, bottom - 1))
          return {
            id: e.id, tag: e.tagName, text: e.innerText, focus: document.activeElement === e,
            visible: top >= 0 && bottom <= innerHeight && e.contains(hit)
          }
        })
        assert.equal(arrival.id, id)
        assert.equal(arrival.tag, tag)
        assert.match(arrival.text, text)
        assert.ok(arrival.visible && arrival.focus, `Bookmark ${id} must reach visible, focused introduction at ${width}px`)
        report.bookmarks.push({ width, ...arrival })
      }
    }
  }
  await page.setViewport({ width: 1440, height: 1000 })
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])
  await page.goto(base, { waitUntil: 'networkidle0' })
  await page.keyboard.press('Tab')
  await page.focus('.home-actions a')
  assert.notEqual(await page.$eval('.home-actions a', (e) => getComputedStyle(e).outlineStyle), 'none')
  await clickText('.home-actions a', 'Explore the house')
  await expectPath('reference-house/')
  await page.goto(base + 'reference-house/exterior-isometrics', { waitUntil: 'networkidle0' })
  await expectPath('reference-house/exterior-isometrics')
  const drawingContext = await page.$eval('.vp-doc', (e) => e.innerText.replace(/\s+/g, ' '))
  assert.match(drawingContext, /The roof and rainwater design remain provisional\./)
  assert.match(drawingContext, /frame setbacks and construction details are not selected by these drawings\./)
  await page.goto(base, { waitUntil: 'networkidle0' })
  await page.keyboard.press('Tab')
  const pdfLink = await page.waitForSelector(readPdfLink, { visible: true })
  await pdfLink.focus()
  assert.ok(await pdfLink.evaluate((a) => a === document.activeElement && getComputedStyle(a).outlineStyle !== 'none'))
  const pdfNavigation = page.waitForResponse((response) =>
    response.url() === new URL(workingEditionPath, base).href &&
    response.request().method() === 'GET' && response.request().isNavigationRequest())
  await page.keyboard.press('Enter')
  assert.equal((await pdfNavigation).status(), 204)
  await pdfLink.dispose()
  await page.goto(base, { waitUntil: 'networkidle0' })
  await clickText('.VPNavBarMenu a', 'Read')
  await expectPath('manuscript/preface')
  await page.goto(base, { waitUntil: 'networkidle0' })
  await clickText('.VPNavBarMenu button', 'Explore')
  await page.waitForSelector('.VPNavBarMenu a[href="/architecture/project/repository"]', { visible: true })
  await clickText('.VPNavBarMenu a', 'Repository guide')
  await expectPath('project/repository')
  await page.reload({ waitUntil: 'networkidle0' })
  assert.match(await page.title(), /^Repository guide/)
  const guide = await page.$eval('.vp-doc', (e) => e.innerText)
  for (const text of ['Project map', 'What is authoritative for what?', 'Build and verification', 'npm run check']) assert.ok(guide.includes(text), text)
  await clickText('.vp-doc a', 'homepage')
  await expectPath('')
  await page.waitForSelector('.home-opening')
  await clickText('.VPNavBarMenu button', 'Explore')
  await page.waitForSelector('.VPNavBarMenu a[href="/architecture/project/repository"]', { visible: true })
  await page.screenshot({ path: resolve(output, 'desktop-navigation.png'), fullPage: true })
  await page.setViewport({ width: 390, height: 844 })
  await page.reload({ waitUntil: 'networkidle0' })
  await page.click('button.VPNavBarHamburger')
  await page.waitForSelector('.VPNavScreen', { visible: true })
  await clickText('.VPNavScreen button', 'Explore')
  await page.waitForSelector('.VPNavScreen a[href="/architecture/project/repository"]', { visible: true })
  await page.waitForFunction(() => {
    const menu = document.querySelector('.VPNavScreen')
    return menu && getComputedStyle(menu).opacity === '1' &&
      !menu.getAnimations({ subtree: true }).some((animation) => animation.playState === 'running')
  })
  await page.screenshot({ path: resolve(output, 'mobile-navigation.png'), fullPage: false })
  await clickText('.VPNavScreen a', 'Repository guide')
  await expectPath('project/repository')
  await page.goto(base, { waitUntil: 'networkidle0' })
  await clickText('.home-utility a', 'Reading guide')
  await expectPath('reading-guide')
  const firstParagraph = '.vp-doc > div > p:first-of-type'
  await page.waitForSelector(firstParagraph + ' a[href="' + workingEditionPath + '"]', { visible: true })
  assert.deepEqual(await page.$$eval(firstParagraph + ' a', (links) => links.map((a) => a.getAttribute('href'))),
    [workingEditionPath, '/architecture/manuscript/preface'])
  await clickText('.VPNavBarTitle a', 'Ovid’s House')
  await expectPath('')
  await page.waitForSelector('.home-opening')
  await page.setJavaScriptEnabled(false)
  await page.goto(base, { waitUntil: 'networkidle0' })
  assert.equal((await page.$$('.home-actions a')).length, 2)
  assert.equal(await page.$('.site-build-provenance'), null, 'Server-rendered homepage must not show a build stamp')
  assert.match(await page.$eval('.vp-doc', (e) => e.innerText), /Ovid’s House explores/)
  assert.deepEqual(report.errors, [], 'Browser JavaScript errors')
  report.result = 'PASS'
  report.navigation = 'Primary links (including the keyboard PDF request), header Read to HTML Preface, legacy introduction bookmarks, repository round-trip/reload through Explore, reading-guide return, desktop and mobile menus, keyboard focus and no-JavaScript entry verified.'
  console.log('Homepage browser review passed: six viewport/theme cases and reader navigation.')
} catch (error) {
  report.result = 'FAIL'
  report.failure = String(error)
  if (page) await page.screenshot({ path: resolve(output, 'failure.png'), fullPage: true }).catch(() => {})
  throw error
} finally {
  writeFileSync(resolve(output, 'review.json'), JSON.stringify(report, null, 2) + '\n')
  if (browser) await browser.close()
  await new Promise((done) => server.close(done))
}
