import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { applyPublicationFigures } from './figures.js'
import { publicationPlatePlacements } from './plates-current.js'
import { linkWorkingEditionPlates, workingEditionPlateCaption } from './reader-plate-links.js'

const guide = readFileSync(new URL('../docs/manuscript/readers-guide.md', import.meta.url), 'utf8')
const partIv = readFileSync(new URL('../docs/manuscript/part-iv.md', import.meta.url), 'utf8')
const composed = applyPublicationFigures('part-iv', partIv)

test('route the three actual drawing links to the first plate, without changing labels or other composition', () => {
  const linkedGuide = linkWorkingEditionPlates('readers-guide', guide)
  const linkedPart = linkWorkingEditionPlates('part-iv', composed)
  assert.match(linkedGuide, /\[two floor plans\]\(part-iv\.md#ground-plate\), then the \[section\]\(part-iv\.md#long-section-plate\)\. The \[Study views\]\(part-iv\.md#fixed-study-plate\)/)
  assert.match(linkedPart, /data-plate-image="\.\.\/\.\.\/publication\/current\/ground-plan\.svg">\n<header class="hk-plate-header"><p class="hk-plate-title" id="ground-plate"/)
  assert.match(linkedPart, /data-plate-image="\.\.\/\.\.\/publication\/current\/principal-section\.svg">\n<header class="hk-plate-header"><p class="hk-plate-title" id="long-section-plate"/)
  assert.match(linkedPart, /data-plate-image="\.\.\/\.\.\/publication\/current\/study-fixed\.svg">\n<header class="hk-plate-header"><p class="hk-plate-title" id="fixed-study-plate"/)
  assert.match(linkedPart, /loaded removal is unproved\. Compare the <a href="#tiled-study-plate">tiled view<\/a>\.<\/p>/)
  assert.match(linkedPart, /data-plate-image="\.\.\/\.\.\/publication\/current\/study-tile\.svg">\n<header class="hk-plate-header"><p class="hk-plate-title" id="tiled-study-plate"/)
  assert.equal(linkedPart.replace(' Compare the <a href="#tiled-study-plate">tiled view</a>.', ' Owner aesthetic approval remains open.').replace(/ id="(?:ground-plate|long-section-plate|fixed-study-plate|tiled-study-plate)"/g, ''), composed)
  assert.equal(linkWorkingEditionPlates('part-v', guide), guide)
})

test('the Working Edition plate check expects the full reader caption and rejects stale composition', () => {
  const timber = publicationPlatePlacements().flatMap(placement => placement.views).find(view => view.image.endsWith('/study-timber.svg'))
  assert.ok(timber)
  const caption = workingEditionPlateCaption(timber.caption)
  const linked = linkWorkingEditionPlates('part-iv', composed).replace(/<\/?a\b[^>]*>/g, '')
  assert.ok(linked.includes(`<p class="hk-plate-caption">${caption}</p>`))
  assert.ok(!`${timber.caption} Compare the tiled view.`.includes(caption))
  assert.equal(workingEditionPlateCaption('A different caption.'), 'A different caption.')
})

test('fail closed on missing, duplicate or already occupied destinations', () => {
  assert.throws(() => linkWorkingEditionPlates('readers-guide', guide.replace('#programme-before-symmetry', '#wrong')), /reader link for two floor plans/)
  assert.throws(() => linkWorkingEditionPlates('readers-guide', guide + guide), /reader link for two floor plans/)
  assert.throws(() => linkWorkingEditionPlates('part-iv', composed.replace('data-plate-image="../../publication/current/ground-plan.svg"', '')), /plate for ground-plan/)
  assert.throws(() => linkWorkingEditionPlates('part-iv', composed + composed), /plate for ground-plan/)
  assert.throws(() => linkWorkingEditionPlates('part-iv', composed.replace('Owner aesthetic approval remains open.', '')), /Study timber caption/)
  assert.throws(() => linkWorkingEditionPlates('part-iv', composed.replace('data-plate-image="../../publication/current/study-tile.svg"', '')), /plate for study-tile/)
  assert.throws(() => linkWorkingEditionPlates('part-iv', composed + '\n<div id="tiled-study-plate"></div>'), /Duplicate Working Edition plate anchor tiled-study-plate/)
  assert.throws(() => linkWorkingEditionPlates('part-iv', composed + '\n<div id="ground-plate"></div>'), /Duplicate Working Edition plate anchor/)
})
