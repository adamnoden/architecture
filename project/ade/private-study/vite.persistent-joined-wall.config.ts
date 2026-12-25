import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { readPersistentJoinedWallSource } from './persistent-joined-wall-source.js'
const root = fileURLToPath(new URL('./', import.meta.url))
const virtualId = 'virtual:ade-persistent-joined-source'
export default defineConfig({
  root, base: './', publicDir: false,
  build: { rollupOptions: { input: fileURLToPath(new URL('./persistent-joined-wall.html', import.meta.url)) } },
  server: { host: '127.0.0.1', fs: { allow: [fileURLToPath(new URL('../../../', import.meta.url))] } },
  plugins: [{
    name: 'private-proposed-joined-source',
    resolveId(id) { return id === virtualId ? '\0' + id : undefined },
    load(id) { return id === '\0' + virtualId ? 'export default ' + JSON.stringify(readPersistentJoinedWallSource()) : undefined },
  }],
})
