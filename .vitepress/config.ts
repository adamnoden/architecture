import { execSync } from 'node:child_process'
import { relative, sep } from 'node:path'
import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import { projectIdentity } from '../project/identity.js'
import { filterPublicNavigation, publicSourceExcludeGlobs } from '../project/public-surface.js'
import { siteIndexable } from '../project/site-settings.js'
import {
  mapNavigationLinks,
  mapSidebarRoutes,
  rewriteMarkdownPageLink,
  rewriteSourceId
} from '../project/site-routes.js'
import { assertNavigationCoverage, nav, sidebar } from './navigation'

assertNavigationCoverage()

function resolveBuildCommit(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA

  try {
    return execSync('git rev-parse HEAD', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim()
  } catch {
    return 'unknown'
  }
}

const buildCommit = resolveBuildCommit()
const buildTimestamp = new Date().toISOString()
const crawlerPolicy = siteIndexable ? 'index, follow' : 'noindex, nofollow, noarchive'
const publicNav = mapNavigationLinks(filterPublicNavigation(nav))
const publicSidebar = mapSidebarRoutes(filterPublicNavigation(sidebar))
const siteBase = '/architecture/'

// Mermaid stays authored as fenced Markdown; the wrapper only supplies VitePress rendering.
export default withMermaid(
  defineConfig({
    title: projectIdentity.name,
    description: 'Architectural design research into permanence through transformation: houses designed to remain durable, repairable and adaptable across time.',
    lang: 'en-GB',
    base: siteBase,
    cleanUrls: true,
    srcExclude: [...publicSourceExcludeGlobs],
    head: [
      ['link', { rel: 'icon', type: 'image/svg+xml', href: '/architecture/favicon.svg' }],
      ['link', { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/architecture/favicon-32.png' }],
      ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/architecture/apple-touch-icon.png' }],
      ['meta', { name: 'robots', content: crawlerPolicy }],
      ['meta', { name: 'googlebot', content: crawlerPolicy }]
    ],

    vite: {
      optimizeDeps: {
        // Mermaid imports these CommonJS modules from its browser ESM chunks.
        include: ['fastdom', 'fastdom/extensions/fastdom-promised.js']
      },
      define: {
        __SITE_BUILD_COMMIT__: JSON.stringify(buildCommit),
        __SITE_BUILD_TIMESTAMP__: JSON.stringify(buildTimestamp)
      }
    },

    rewrites: rewriteSourceId,

    markdown: {
      config(md) {
        md.core.ruler.after('inline', 'public-routes', (state) => {
          const realPath = state.env.realPath ?? state.env.path
          if (!realPath) return

          const sourceFile = relative(process.cwd(), realPath).split(sep).join('/')
          for (const token of state.tokens) {
            if (!token.children) continue
            for (const child of token.children) {
              if (child.type !== 'link_open') continue
              const href = child.attrGet('href')
              if (!href) continue
              child.attrSet('href', rewriteMarkdownPageLink(href, sourceFile))
            }
          }
        })
        // Site-only: do not put browser controls in the shared book source.
        md.core.ruler.before('public-routes', 'editor-pages-links', (state) => {
          const realPath = state.env.realPath ?? state.env.path
          if (!realPath || relative(process.cwd(), realPath).split(sep).join('/') !== 'docs/reference-house/README.md') return

          const previews = [
            {
              admission: process.env.OVID_FAMILY_BATH_PAGES_ADMITTED,
              name: 'Family Bath',
              html: `<p><a data-family-bath-preview="true" href="${siteBase}door.html" target="_self">Try moving the Family Bath door</a> in Chrome. It changes the first-floor plan preview, not the house.</p>\n`,
            },
            {
              admission: process.env.OVID_STUDY_ROOM_USE_PAGES_ADMITTED,
              name: 'Study room use',
              html: `<p><a data-study-room-use-preview="true" href="${siteBase}room-use.html" target="_self">Try changing the Study's use</a> in Chrome. Compare a dry reading room and see which technical evidence needs reassessment.</p>\n`,
            },
          ].filter(({ admission, name }) => {
            if (admission === undefined || admission === '' || admission === 'false') return false
            if (admission !== 'true') throw new Error(`Invalid ${name} Pages build admission`)
            return true
          })
          if (!previews.length) return

          const tokens = state.tokens
          const headings = tokens.flatMap((token, index) =>
            token.type === 'heading_open' && token.tag === 'h2' && token.level === 0 &&
              tokens[index + 1]?.content === 'Drawings' ? [index] : [])
          const heading = headings[0]
          const intro = tokens[heading + 4]
          if (headings.length !== 1 || tokens[heading + 2]?.type !== 'heading_close' ||
              tokens[heading + 3]?.type !== 'paragraph_open' || intro?.type !== 'inline' ||
              !intro.children?.some(token => token.type === 'link_open' && token.attrGet('href') === '../drawings.md') ||
              tokens[heading + 5]?.type !== 'paragraph_close') {
            throw new Error('Expected one Reference House Drawings introduction for the editor Pages links')
          }

          const links = previews.map(({ html }) => {
            const preview = new state.Token('html_block', '', 0)
            preview.block = true
            preview.content = html
            return preview
          })
          tokens.splice(heading + 6, 0, ...links)
        })
      }
    },

    themeConfig: {
      siteTitle: projectIdentity.name,
      search: {
        provider: 'local'
      },
      outline: {
        level: [2, 3],
        label: 'On this page'
      },
      sidebarMenuLabel: 'Contents',
      nav: [
        ...publicNav,
        {
          text: 'PDF',
          items: [
            { text: 'Technical Edition', link: `/architecture/${projectIdentity.slug}.pdf` },
            { text: 'Primer · short introduction', link: `/architecture/${projectIdentity.slug}-primer.pdf` }
          ]
        }
      ],
      sidebar: publicSidebar
    }
  })
)
