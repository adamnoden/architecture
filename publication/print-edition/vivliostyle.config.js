import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from '@vivliostyle/cli'

const root = dirname(fileURLToPath(import.meta.url))
const proof = resolve(root, '../.proof/print-edition')

export default defineConfig({
  title: 'Ovid’s House — Print Edition',
  language: 'en-GB',
  size: '176mm,250mm',
  entryContext: resolve(proof, 'work'),
  entry: [{ path: 'book.html', title: 'Ovid’s House' }],
  theme: [resolve(proof, 'work/fonts.css'), resolve(root, 'theme.css')],
  toc: false,
  workspaceDir: resolve(proof, 'vivliostyle'),
  output: { path: resolve(proof, 'ovids-house-print-edition.pdf'), format: 'pdf' }
})
