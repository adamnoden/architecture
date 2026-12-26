import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { composeBook } from './book.js'

// Only this verified rendered draft may cross the isolated proof boundary.
export const publicPrintFilename = 'ovids-house-print-edition.pdf'
const sha256 = (value: Buffer | string) => createHash('sha256').update(value).digest('hex')
const parseRecord = (value: Buffer): Record<string, unknown> => {
  const parsed: unknown = JSON.parse(value.toString('utf8'))
  assert.ok(parsed && typeof parsed === 'object' && !Array.isArray(parsed), 'Invalid Print receipt')
  return parsed as Record<string, unknown>
}

type ExpectedPrint = Pick<ReturnType<typeof composeBook>, 'html' | 'pages' | 'snapshot'>

export function validateVerifiedPrint(pdf: Buffer, receiptBytes: Buffer, verifiedBytes: Buffer,
  expected: ExpectedPrint, plates: readonly unknown[]): string {
  assert.ok(pdf.length > 5 && pdf.subarray(0, 5).toString('ascii') === '%PDF-', 'Missing rendered Print PDF')
  const receipt = parseRecord(receiptBytes), verified = parseRecord(verifiedBytes)
  const digest = sha256(pdf)
  assert.deepEqual(verified, { pages: expected.pages.length, pdfSha256: digest, receiptSha256: sha256(receiptBytes) },
    'Print verification receipt is stale or does not bind this exact PDF')
  assert.equal(receipt.edition, 'Print Edition')
  assert.equal(receipt.maturity, 'private reading proof')
  assert.deepEqual(receipt.trim, { widthMm: 176, heightMm: 250 })
  // The authored receipt is JSON: optional undefined titles are omitted on disk.
  const expectedReceiptPages: unknown = JSON.parse(JSON.stringify(expected.pages))
  assert.deepEqual(receipt.pages, expectedReceiptPages, 'Print receipt leaves differ from current authored sequence')
  assert.equal(receipt.manuscriptSha256, sha256(expected.html), 'Print manuscript differs from current source')
  assert.deepEqual(receipt.inputs, Object.fromEntries(expected.snapshot), 'Print source inputs differ')
  assert.deepEqual(receipt.assets, plates, 'Print artwork differs')
  assert.equal(expected.pages.filter(page => page.plate).length, plates.length, 'Print plate inventory differs')
  return digest
}

// The current reading edition contains no external links, file attachments,
// embedded work documents or executable PDF actions. Internal destinations are fine.
const forbiddenPdfNames = new Set([
  '/EmbeddedFiles', '/EmbeddedFile', '/Filespec', '/EF', '/FileAttachment',
  '/JavaScript', '/JS', '/Launch', '/RichMedia', '/SubmitForm', '/GoToR', '/URI', '/AA'
])
const privateReference = /file:\/\/|\/(?:home\/runner\/|workspace\/|Users\/)|(?:publication[\\/])?\.proof[\\/]|(?:work[\\/])?receipt\.json|verified\.json/i

export function validatePrintPdfObjects(value: unknown, metadata: string): void {
  assert.ok(value && typeof value === 'object' && !Array.isArray(value), 'Invalid qpdf inspection')
  const inspection = value as Record<string, unknown>
  assert.ok(Array.isArray(inspection.qpdf) && inspection.qpdf.length > 0, 'Missing qpdf object inspection')
  if (inspection.attachments !== undefined) assert.deepEqual(inspection.attachments, {}, 'Unexpected Print attachment')
  const visit = (node: unknown): void => {
    if (typeof node === 'string') {
      assert.ok(!forbiddenPdfNames.has(node) && !privateReference.test(node), 'Unexpected private reference or PDF action')
    } else if (Array.isArray(node)) node.forEach(visit)
    else if (node && typeof node === 'object') {
      for (const [key, child] of Object.entries(node)) {
        assert.ok(!forbiddenPdfNames.has(key), 'Unexpected PDF attachment/action: ' + key)
        visit(child)
      }
    }
  }
  visit(value)
  assert.ok(!privateReference.test(metadata), 'Private Print PDF metadata reference')
}

export function validatePrintSurface(paths: readonly string[], published: boolean): void {
  assert.equal(new Set(paths).size, paths.length, 'Duplicate Pages path')
  assert.ok(paths.every(path => path.length > 0 && !path.startsWith('/') && !path.includes('\\') &&
    !/[\0\r\n]/.test(path) && path.split('/').every(part => part !== '' && part !== '.' && part !== '..')),
  'Unsafe Pages path')
  // Also refuse flattened copies of the known private proof payload; no wildcard
  // directory copying is permitted, even when the Print folder name was lost.
  const privateName = /(?:^|\/)(?:receipt\.json|verified\.json|book\.html|fonts\.css)$/i
  const privateRoot = /^(?:work|vivliostyle|images|fonts)(?:\/|$)/i
  const printPaths = paths.filter(path => /(?:^|\/)\.proof(?:\/|$)|print[-_ ]edition/i.test(path) ||
    privateName.test(path) || privateRoot.test(path))
  assert.deepEqual(printPaths, published ? [publicPrintFilename] : [], 'Unexpected Print proof or duplicate public draft')
}

function regularBytes(file: string): Buffer {
  const st = lstatSync(file)
  assert.ok(st.isFile() && !st.isSymbolicLink() && st.nlink === 1 && st.size > 0 && realpathSync(file) === file,
    'Invalid Print proof file: ' + file)
  return readFileSync(file)
}

export function listPrintSurface(root: string): string[] {
  assert.ok(realpathSync(root) === root && lstatSync(root).isDirectory(), 'Invalid Pages root')
  const walk = (dir: string): string[] => {
    const names = readdirSync(dir, { encoding: 'buffer' }).map(raw => {
      const name = raw.toString('utf8')
      assert.ok(Buffer.from(name, 'utf8').equals(raw) && name !== '.' && name !== '..' &&
        !/[\/\\\0\r\n]/.test(name), 'Unrepresentable Pages path')
      return name
    })
    return names.sort().flatMap(name => {
      const path = join(dir, name), relative = path.slice(root.length + 1)
      const st = lstatSync(path)
      assert.ok(!st.isSymbolicLink() && realpathSync(path) === path &&
        (st.isDirectory() || (st.isFile() && st.nlink === 1)), 'Noncanonical Pages entry: ' + relative)
      return st.isDirectory() ? [relative, ...walk(path)] : [relative]
    })
  }
  return walk(root)
}

function main(): void {
  assert.deepEqual(process.argv.slice(2), [], 'Print release takes no path overrides')
  const root = resolve(fileURLToPath(new URL('../..', import.meta.url)))
  assert.equal(realpathSync(root), root, 'Noncanonical repository root')
  const proof = join(root, 'publication/.proof/print-edition')
  const dist = join(root, '.vitepress/dist')
  assert.ok(realpathSync(dist) === dist && lstatSync(dist).isDirectory(), 'Invalid Pages root')
  validatePrintSurface(listPrintSurface(dist), false)
  const source = join(proof, publicPrintFilename), pdf = regularBytes(source)
  const receipt = regularBytes(join(proof, 'work/receipt.json'))
  const verified = regularBytes(join(proof, 'verified.json'))
  const plates = JSON.parse(regularBytes(join(root, 'publication/print-edition/plates.json')).toString('utf8'))
  assert.ok(Array.isArray(plates), 'Invalid Print plates')
  const expected = composeBook()
  const digest = validateVerifiedPrint(pdf, receipt, verified, expected, plates)

  // Inspect, do not rewrite: the artifact must remain the verified rendered bytes.
  execFileSync('qpdf', ['--check', source], { stdio: 'inherit' })
  const qpdf = JSON.parse(execFileSync('qpdf', ['--json', source], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }))
  const metadata = execFileSync('pdfinfo', [source], { encoding: 'utf8' }) +
    execFileSync('pdfinfo', ['-meta', source], { encoding: 'utf8' })
  validatePrintPdfObjects(qpdf, metadata)
  assert.ok(regularBytes(source).equals(pdf), 'Print PDF changed after verification')

  const published = join(dist, publicPrintFilename)
  writeFileSync(published, pdf, { flag: 'wx' })
  assert.ok(regularBytes(published).equals(pdf), 'Published Print PDF differs from verified bytes')
  validatePrintSurface(listPrintSurface(dist), true)
  console.log(`Verified public Print Edition draft: ${expected.pages.length} B5 pages, ${plates.length} plates, SHA-256 ${digest}`)
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) main()
