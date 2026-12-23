import { entry, matchesEntry, protocol } from './entry-protocol.js'

// A ticket is for one UI operation only. In-flight checks cannot revive an old page or selection.
let serial = 0
let stopped = false
let suspended = false
export const begin = () => ++serial
export const current = (ticket: number) => !stopped && !suspended && ticket === serial
const main = document.querySelector('main')!
const status = document.getElementById('entry-status')!

function conceal() {
  begin()
  main.hidden = main.inert = true
  status.hidden = false
  status.textContent = 'Study entry unavailable. Reload to check again.'
}

window.addEventListener('pagehide', () => {
  suspended = true
  conceal()
})
window.addEventListener('pageshow', event => {
  // Never reactivate the old document or resume its pending requests.
  if (event.persisted) location.reload()
})

export async function check(ticket: number, revision: string) {
  if (!current(ticket)) return false
  const url = new URL(entry, location.origin).href
  try {
    if (location.href !== url || navigator.serviceWorker?.controller ||
      document.querySelector('meta[name="study-entry"]')?.getAttribute('content') !== protocol + '/' + revision) {
      throw new Error('Unexpected entry')
    }
    const response = await fetch(url, {
      cache: 'no-store', mode: 'same-origin', redirect: 'error', credentials: 'omit',
      referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000),
    })
    const html = await response.text()
    const assets = document.querySelectorAll('script[type="module"][src], link[rel="stylesheet"][href]')
    if (!matchesEntry(response, url, html, revision) || navigator.serviceWorker?.controller ||
      location.href !== url || assets.length !== 2 ||
      !Array.from(assets).every(asset => html.includes(asset.outerHTML.replace('crossorigin=""', 'crossorigin')))) throw new Error('Unavailable')
    return current(ticket)
  } catch {
    if (current(ticket)) {
      stopped = true
      conceal()
    }
    return false
  }
}
