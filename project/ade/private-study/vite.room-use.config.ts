import { protocol } from './entry-protocol.js'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { candidatePlanMethod, createCandidatePlanScene } from '../../../compiler/reference-house/current-design/candidate-plan.js'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareRoomUseComparison } from '../../../compiler/reference-house/room-use/comparison.js'
import { loadJoinedWallReference } from './joined-wall-reference.js'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.js'

const root = fileURLToPath(new URL('./', import.meta.url))
const virtualId = 'virtual:ade-room-use-document'
let compiledDocument: Promise<RoomUseBrowserDocument> | undefined

async function loadRoomUseDocument() {
  const design = readGeorgianDesignSnapshot()
  const basis = await prepareRoomUseComparison(design)
  const plan = createCandidatePlanScene(design, 'GROUND')
  // The shared schematic view centres the nominal envelope on its sheet.
  // Derive the overlay's origin from the rendered sheet and the same scale.
  const { scaleDenominator } = candidatePlanMethod
  const { widthMm, depthMm } = design.envelope
  return {
    basis,
    joinedWallReference: await loadJoinedWallReference(design),
    planSourceId: design.source.id,
    planSvg: renderDrawingSceneV2Svg(plan),
    projection: {
      scaleDenominator,
      modelBounds: { x: 0, y: 0, width: widthMm, height: depthMm },
      paperOrigin: {
        x: (plan.widthMm - widthMm / scaleDenominator) / 2,
        y: (plan.heightMm - depthMm / scaleDenominator) / 2,
      },
    },
  }
}

export type RoomUseBrowserDocument = Awaited<ReturnType<typeof loadRoomUseDocument>>

export default defineConfig({
  root,
  base: './',
  publicDir: false,
  build: { rollupOptions: { input: fileURLToPath(new URL('./room-use.html', import.meta.url)) } },
  server: { host: '127.0.0.1', fs: { allow: [fileURLToPath(new URL('../../../', import.meta.url))] } },
  plugins: [{
    name: 'ade-room-use-document',
    async transformIndexHtml(html) {
      compiledDocument ??= loadRoomUseDocument()
      return html.replace("__STUDY_ENTRY__", protocol + "/" + (await compiledDocument).basis.sourceRevision)
    },
    resolveId(id) { return id === virtualId ? '\0' + id : undefined },
    async load(id) {
      if (id !== '\0' + virtualId) return undefined
      compiledDocument ??= loadRoomUseDocument()
      return 'export default ' + JSON.stringify(await compiledDocument)
    },
  }],
})
