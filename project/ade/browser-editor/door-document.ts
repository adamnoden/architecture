import type { Plugin } from 'vite'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'

/** Build-time embed of the nominal source only; never an owner draft or a synthetic study. */
export function doorDocument(): Plugin {
  const name = 'virtual:ade-door-document'
  return {
    name: 'ade-door-document',
    resolveId(id) { return id === name ? '\0' + name : undefined },
    load(id) {
      if (id === '\0' + name) return 'export default ' + JSON.stringify(readGeorgianDesignSnapshot())
      return undefined
    },
  }
}
