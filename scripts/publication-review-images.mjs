import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { extractText, renderPageAsImage } from 'unpdf'

// Actual PDF review bytes, not an automated visual or owner acceptance.
const [directory, manifestPath, ...flags] = process.argv.slice(2)
if (!directory || !manifestPath) throw new Error('Use OUTPUT_DIRECTORY VALIDATED_MANIFEST [--inline]')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const checkout = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, 'utf8'))
if (manifest.schemaVersion !== 1 || checkout !== process.env.GITHUB_SHA
    || manifest.source?.checkout !== checkout || manifest.source.head !== event.pull_request?.head?.sha
    || manifest.source.base !== event.pull_request?.base?.sha) throw new Error('Review images require the exact validated publication source')
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const output = resolve(directory)
await mkdir(output, { recursive: true })
const runtime = { runId: process.env.GITHUB_RUN_ID, attempt: Number(process.env.GITHUB_RUN_ATTEMPT), job: process.env.GITHUB_JOB }
if (!/^\d+$/.test(runtime.runId ?? '') || !Number.isSafeInteger(runtime.attempt) || runtime.attempt < 1 || !runtime.job) throw new Error('Review requires an identified workflow attempt')
const report = { schemaVersion: 1, source: manifest.source, runtime, books: [], images: [], visualAcceptance: false }
for (const [edition, file, fallbackPage] of [
  ['workingEdition', 'publication/dist/ovids-house.pdf', 2],
  ['primer', 'publication/dist/ovids-house-primer.pdf', 1],
]) {
  const entry = manifest.objects.find(o => o.edition === edition)
  const bytes = await readFile(file), pdfSha256 = hash(bytes)
  if (entry?.file !== file || entry.sha256 !== pdfSha256 || entry.bytes !== bytes.length
      || !Number.isSafeInteger(entry.pages) || entry.pages < fallbackPage) throw new Error('PDF bytes differ from the validated manifest: ' + edition)
  const extracted = await extractText(new Uint8Array(bytes), { mergePages: false })
  if (extracted.totalPages !== entry.pages || !Array.isArray(extracted.text) || extracted.text.length !== entry.pages) throw new Error('Actual PDF pagination differs: ' + edition)
  const texts = extracted.text
  const tracePages = texts.flatMap((text, i) => text.normalize('NFKC').includes(checkout.slice(0, 7)) ? [i + 1] : [])
  if (tracePages.length === 0) throw new Error('No rendered page identifies the checked-out publication revision: ' + edition)
  const selected = [...new Set([fallbackPage, ...tracePages])].sort((a, b) => a - b)
  if (selected.length > 4) throw new Error('Unexpected provenance fan-out; inspect the publication before selecting review pages')
  report.books.push({ edition, file, pdfSha256, bytes: bytes.length, pages: entry.pages,
    normalizedTextPageSha256: texts.map(text => hash(text.replace(/\s+/gu, ' ').trim())) })
  for (const page of selected) {
    // Supply fresh binary bytes: PDF.js owns the buffer passed to each call.
    const rendered = await renderPageAsImage(new Uint8Array(bytes), page, {
      canvasImport: () => import('@napi-rs/canvas'), scale: 1.5,
    })
    if (typeof rendered === 'string') throw new Error('Expected rendered PNG bytes')
    const png = Buffer.from(rendered)
    if (!png.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw new Error('Renderer did not return PNG')
    const width = png.readUInt32BE(16), height = png.readUInt32BE(20)
    if (width < 300 || height < 300 || width > 3000 || height > 3000) throw new Error('Unexpected review image dimensions')
    const name = edition + '-page-' + page + '.png'
    const image = { edition, page, selection: tracePages.includes(page) ? 'checkout-provenance' : 'fixed-reference-page', file: name, pdfSha256, pngSha256: hash(png), pngGitBlob: createHash('sha1').update('blob ' + png.length + '\0').update(png).digest('hex'), width, height }
    await writeFile(join(output, name), png)
    report.images.push(image)
    if (flags.includes('--inline')) {
      const base64 = png.toString('base64'), chunkSize = 6000
      const chunks = Math.ceil(base64.length / chunkSize)
      process.stdout.write('PUBLICATION_REVIEW_PNG ' + JSON.stringify({
        source: manifest.source, runtime, ...image, chunks, base64Length: base64.length,
      }) + '\n')
      for (let index = 0; index < chunks; index++) process.stdout.write('PUBLICATION_REVIEW_PNG_CHUNK ' + JSON.stringify({
        file: name, index, data: base64.slice(index * chunkSize, (index + 1) * chunkSize),
      }) + '\n')
    }
  }
}
await writeFile(join(output, 'review.json'), JSON.stringify(report, null, 2) + '\n')
process.stdout.write('PUBLICATION_REVIEW_SUMMARY ' + JSON.stringify(report) + '\n')
