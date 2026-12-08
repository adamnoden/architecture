import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { doorDocument } from './door-document.js'

/** Review artifact only: no public directory, engineering transport or deployment. */
export default defineConfig({
  root: fileURLToPath(new URL('./', import.meta.url)),
  base: '/architecture/',
  publicDir: false,
  build: {
    assetsDir: 'assets/ade-door',
    sourcemap: false,
    rollupOptions: { input: fileURLToPath(new URL('./door.html', import.meta.url)) },
  },
  plugins: [doorDocument()],
})
