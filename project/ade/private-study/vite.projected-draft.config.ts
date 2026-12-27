import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { readProjectedDraftSource } from './projected-draft-source.js'
const root = fileURLToPath(new URL('./', import.meta.url))
const virtualId = 'virtual:ade-projected-draft-source'
export default defineConfig({
  root, base: './', publicDir: false,
  build: { rollupOptions: { input: fileURLToPath(new URL('./projected-draft.html', import.meta.url)) } },
  server: { host: '127.0.0.1', fs: { allow: [fileURLToPath(new URL('../../../', import.meta.url))] } },
  plugins: [{
    name: 'private-projected-draft-source',
    resolveId(id) { return id === virtualId ? '\0' + id : undefined },
    load(id) { return id === '\0' + virtualId ? 'export default ' + JSON.stringify(readProjectedDraftSource()) : undefined },
  }],
})
