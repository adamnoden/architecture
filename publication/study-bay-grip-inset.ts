import type { compileStudyBayTrial } from '../compiler/reference-house/current-design/assemblies/study-bay-trial.js'

export const studyBayGripInsetSource = 'project/ias/studies/removable-study-bay/results.json'

const timberImagePattern = /<img class="hk-plate-drawing" src="\.\.\/\.\.\/publication\/current\/study-timber\.svg"[^>]*>/g
const approvalSentence = ' Owner aesthetic approval remains open.'

const style = `<style>
.study-bay-grip { position: absolute; left: 22mm; right: 22mm; top: calc(176mm + (var(--publication-page-height) - 250mm) * .18); border-top: .18mm solid #aaa; font: 8.3pt/1.38 var(--publication-sans); color: #222; }
.study-bay-grip p { margin: 0; font: inherit; }
.study-bay-grip .study-bay-grip-title { margin: 1.2mm 0 1mm; font-size: 9.5pt; font-weight: 700; }
.study-bay-grip-columns { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }
.study-bay-grip-columns > div + div { border-left: .18mm solid #bbb; padding-left: 4mm; }
.study-bay-grip .study-bay-grip-heading { font-weight: 700; }
.study-bay-grip-diagram { display: flex; align-items: center; gap: 3mm; height: calc(46pt + (var(--publication-page-height) - 250mm) * .53); }
.study-bay-grip-face { display: block; height: 100%; width: auto; }
.study-bay-grip-face path { vector-effect: non-scaling-stroke; }
.study-bay-grip-throat { display: block; width: 126pt; height: 48pt; }
.study-bay-grip text { font: 8.3px var(--publication-sans); fill: #222; }
.study-bay-grip .study-bay-grip-conclusion { margin-top: 1mm; }
</style>`

export function insertStudyBayGripInset(markdown: string, source: string): string {
  const { schema, failed } = JSON.parse(source) as { schema: string; failed: ReturnType<typeof compileStudyBayTrial> }
  if (schema !== 'ias-study-bay-replays/1' || failed?.state !== 'geometry-rejected'
    || !failed.selected || !failed.geometry || !failed.checks
    || !failed.diagnostics.some(({ code }) => code === 'IAS_BAY_GRIP_INACCESSIBLE')) {
    throw new Error('Study bay inset requires the rejected grip replay and its geometry.')
  }
  const [timberImage, duplicate] = markdown.match(timberImagePattern) ?? []
  if (!timberImage || duplicate || markdown.includes('study-bay-grip-columns') || markdown.split(approvalSentence).length !== 2) {
    throw new Error('Study bay inset requires one unmodified timber illustration and caption.')
  }

  const { selected, geometry, checks, request: { parameters } } = failed
  const [left, bottom, right, top] = selected.trialFaceXZMm
  const scale = 80 / (top - bottom)
  const x = (mm: number) => (mm - left) * scale + 2
  const y = (mm: number) => (top - mm) * scale + 2
  const faceWidth = x(right) - 2
  const screws = geometry.retainers.map(({ centreXZMm: [cx, cz] }) => `<circle cx="${x(cx)}" cy="${y(cz)}" r="1.5"/>`).join('')
  const pulls = geometry.pulls.map(({ centreXZMm: [cx, cz] }) => `<path d="M${x(cx) - 2.5} ${y(cz)}h5"/>`).join('')
  const lands = geometry.lands.map(({ centreXMm, widthMm, topZMm }) => `<path d="M${x(centreXMm - widthMm / 2)} ${y(topZMm) + 1}h${widthMm * scale}"/>`).join('')

  // These blocks indicate the face and pull-head allowances, without a hardware profile.
  const throat = checks.fingerThroatMm
  const finger = parameters.fingerThicknessMm
  const faceEdge = 43
  const along = (mm: number) => faceEdge + 1.25 * mm
  const head = along(throat)
  const limit = along(finger)
  const draw = parameters.drawMm
  const inset = `<div class="study-bay-grip" aria-label="Window-side panel grip screen">${style}
<p class="study-bay-grip-title">Window-side panel · grip screen</p>
<div class="study-bay-grip-columns">
<div><p class="study-bay-grip-heading">Seated face</p><div class="study-bay-grip-diagram">
<svg class="study-bay-grip-face" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${faceWidth + 4} 86" role="img" aria-label="Seated panel, screws, pulls and supports"><rect x="2" y="2" width="${faceWidth}" height="80" fill="#eee" stroke="#222" stroke-width="6" vector-effect="non-scaling-stroke"/><g fill="#222">${screws}</g><g fill="none" stroke="#222" stroke-width="7.5">${pulls}${lands}</g></svg>
<div><p>${geometry.retainers.length} screws · ${geometry.pulls.length} pulls</p><p>${geometry.lands.length} supports · no lift</p></div>
</div></div>
<div><p class="study-bay-grip-heading">Pull clearance</p><div class="study-bay-grip-diagram">
<svg class="study-bay-grip-throat" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 126 48" role="img" aria-label="${throat} millimetres clear versus ${finger} millimetres required by the grip screen">
<g transform="translate(0 3)">
<rect x="${along(-selected.sizeMm[2])}" y="15" width="${selected.sizeMm[2] * 1.25}" height="13" fill="#eee" stroke="#333" stroke-width=".7"/>
<rect x="${head}" y="15" width="${parameters.pullHeadDepthMm * 1.25}" height="13" fill="#eee" stroke="#777" stroke-width=".7"/>
<path d="M${faceEdge} 12H${head}M${faceEdge} 10v5M${head} 10v5" fill="none" stroke="#777" stroke-width=".6"/>
<path d="M${faceEdge} 32H${limit}" fill="none" stroke="#333" stroke-width=".7" stroke-dasharray="2 2"/>
<path d="M${faceEdge} 29v5M${limit} 29v5" fill="none" stroke="#333" stroke-width=".7"/>
<text x="3" y="24">Face</text><text x="${along(parameters.pullProjectionMm) + 4}" y="24">Pull head</text>
<text x="${faceEdge + 2}" y="6">${throat} mm clear</text><text x="${faceEdge + 2}" y="42">${finger} mm test</text>
</g></svg>
</div></div>
</div>
<p class="study-bay-grip-conclusion">The ${finger} mm grip fails and the face stays seated. Withdrawal would require a straight ${draw} mm draw.</p>
</div>`
  return markdown.replace(timberImage, () => `${timberImage}\n${inset}`).replace(approvalSentence, '')
}
