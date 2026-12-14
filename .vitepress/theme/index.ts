import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import ControlGraph from './ControlGraph.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('ControlGraph', ControlGraph)
  }
} satisfies Theme
