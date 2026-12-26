import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { capturePublicationSourceSnapshot } from '../preparation.js'
import { studyBaySourcePaths } from './study-bay-plates.js'

type Reader = (path: string) => Buffer
type Pins = Record<string, {sha256: string; anchors: Record<string, Record<string, string>>}>
const root = 'publication/print-edition/'
const chapters = [
  'The Obvious, Eventually', 'The life of a house', 'What should remain', 'Where things meet',
  'When things go wrong', 'The geography of maintenance', 'The occupied room',
  'Inheriting the house', 'A house in practice', 'After the work', 'Sources'
]
const sequence = [
  '1:selective-permanence-platform', '3:designed-interface-functions',
  '3:window-in-place', '3:window-removed', '4:failure-architecture-sequence',
  '5:maintenance-geography-route', '6:study-bay-context', '6:study-bay-renewal',
  '8:south-east', '8:ground-plan', '8:first-floor-development', '8:principal-section', '8:service-section'
]
const hash = (s: string) => createHash('sha256').update(s).digest('hex')

export function select(text: string, prefix: string) {
  const matches = text.split(/\r?\n/).filter(line => line.startsWith(prefix))
  if (!prefix || matches.length !== 1) throw new Error('Ambiguous or missing Print anchor: ' + prefix)
  return matches[0]
}

function inline(text: string) {
  return text.replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, '$1')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
    .replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '<i>$1</i>')
    .replace(/\[(\d+)\]/g, '<sup>$1</sup>')
}

export const readSource: Reader = path => readFileSync(new URL('../../' + path, import.meta.url))

export function composeBook(read: Reader = readSource) {
  const local = (file: string) => read(root + file).toString()
  const sources: Pins = JSON.parse(local('sources.json'))
  const files = ['opening.md', 'argument.md', 'closing.md', 'notes.md']
  const snapshot = capturePublicationSourceSnapshot([...Object.keys(sources), ...studyBaySourcePaths,
    'project/had/studies/north-corridor/source.ts', root + 'first-floor-development.ts',
    ...[...files, 'book.html', 'theme.css', 'sources.json', 'plates.json', 'study-bay-plates.ts'].map(file => root + file)], read)
  const covered = new Set<string>()
  for (const [path, pin] of Object.entries(sources)) {
    const text = read(path).toString()
    for (const [chapter, anchors] of Object.entries(pin.anchors)) {
      for (const [prefix, digest] of Object.entries(anchors)) {
        if (hash(select(text, prefix)) !== digest) throw new Error('Changed Print anchor: ' + prefix)
        covered.add(chapter)
      }
    }
    if (snapshot.get(path) !== pin.sha256) throw new Error('Review changed Print source: ' + path)
  }
  const preface = read('docs/manuscript/preface.md').toString()
  const headings: string[] = []
  let chapter = ''
  const ids = new Set(['title', 'contents'])
  const leaves = files.flatMap(file => {
    const [before, ...entries] = local(file).trim().split(/^## /m)
    if (before || !entries.length) throw new Error('Unexpected Print front matter: ' + file)
    return entries
  }).map((leaf, index) => {
    const [header, ...blocks] = leaf.trim().split(/\n\n+/)
    const [id, label, title] = header.split(' | ')
    if (!/^[a-z-]+$/.test(id) || ids.has(id) || !blocks.length) throw new Error('Invalid Print leaf: ' + id)
    ids.add(id)
    if (label) {
      chapter = label
      headings.push(title)
    }
    if (!covered.has(chapter)) throw new Error('Missing chapter authority: ' + chapter)
    let plate = ''
    const heading = title ? '<header><small>' + label + '</small><h1>' + inline(title) + '</h1></header>' : ''
    const body = heading + blocks.map(block => {
      if (block.startsWith('@')) {
        const [name, alt, subject, caption, extra] = block.slice(1).split(' | ')
        if (plate || !alt || !subject || !caption || extra) throw new Error('Invalid Print caption: ' + id)
        plate = name
        return '<figure><img src="images/' + name + '.svg" alt="' + inline(alt) + '">' +
          '<figcaption><i>' + inline(subject) + '</i> ' + inline(caption) + '</figcaption></figure>'
      }
      if (block.startsWith('### ')) return '<h2>' + inline(block.slice(4)) + '</h2>'
      return '<p>' + inline(block.startsWith('=') ? select(preface, block.slice(1)) : block) + '</p>'
    }).join('\n')
    return {id, chapter, title, body, plate, page: index + 3}
  })
  const contents = leaves.filter(l => l.title)
  if (headings.join('|') !== chapters.join('|') ||
      contents.map(l => l.chapter).join() !== 'Preface,1,2,3,4,5,6,7,8,9,Notes') throw new Error('Print chapter order')
  const plates = leaves.filter(l => l.plate)
  if (plates.map(l => l.chapter + ':' + l.plate).join() !== sequence.join()) throw new Error('Print plate order')
  for (const first of ['window-in-place', 'study-bay-context', 'ground-plan', 'principal-section']) {
    const i = plates.findIndex(l => l.plate === first)
    if (plates[i].page % 2 || plates[i + 1].page !== plates[i].page + 1) throw new Error('Print pair must face: ' + first)
  }
  const toc = contents.map(l => '<div><span>' + l.page + '</span>' +
    l.title + '</div>').join('')
  const front = [
    {id: 'title', body: '<h1>Ovid’s House</h1><p class="subtitle">An argument for selective permanence</p><small>Draft reading proof</small>', page: 1},
    {id: 'contents', body: '<h1>Contents</h1>' + toc, page: 2}
  ].map(l => ({...l, chapter: '', plate: ''}))
  const pages = [...front, ...leaves]
  const sections = pages.map(({id, body, chapter, page, plate}) =>
    '<section class="leaf' + (chapter === 'Notes' ? ' notes' : '') + '" id="' + id + '" data-plate="' + plate + '">' +
    body + (chapter ? '<footer>' + page + '</footer>' : '') + '</section>').join('\n')
  const template = local('book.html')
  if (template.split('<!-- leaves -->').length !== 2) throw new Error('Print template insertion')
  const html = template.replace('<!-- leaves -->', () => sections)
  if (/https?:|github\.com|Appendix|Revision|Reader.s Guide|Plate [A-M]\.|(?:HAD|IAS|STR)-/.test(html)) {
    throw new Error('Print contains navigation or editorial apparatus')
  }
  const notes = [...html.matchAll(/<sup>(\d+)<\/sup>/g)].map(m => m[1])
  if (notes.join() !== '1,2,3,4,5,6,7,8,9,1,2,3,4,5,6,7,8,9') throw new Error('Unpaired Print notes')
  return {html, snapshot, sources, pages: pages.map(({body, ...meta}) => ({
    ...meta, text: body.replace(/<[^>]+>/g, ' ').replaceAll('&amp;', '&').replaceAll('&quot;', '"').trim()
  }))}
}
