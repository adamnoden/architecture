import { defineLoader } from 'vitepress'

declare const data: boolean
export { data }

export default defineLoader({
  load() {
    const admitted = process.env.OVID_FAMILY_BATH_PAGES_ADMITTED
    if (admitted === undefined || admitted === '' || admitted === 'false') return false
    if (admitted === 'true') return true
    throw new Error('Invalid Family Bath Pages build admission')
  }
})
