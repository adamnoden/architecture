// Distinct leading letters survive the browser PDF name-token limit even with the long Part IV URL prefix.
const plateLinks = [
  { label: 'two floor plans', prose: 'programme-before-symmetry', asset: 'ground-plan', plate: 'ground-plate' },
  { label: 'section', prose: 'section-as-architecture', asset: 'principal-section', plate: 'long-section-plate' },
  { label: 'Study views', prose: 'quiet-walls-and-selective-infrastructure', asset: 'study-fixed', plate: 'fixed-study-plate' }
] as const

const tiledView = { asset: 'study-tile', plate: 'tiled-study-plate', label: 'tiled view' } as const
const timberCaptionEnd = ' Owner aesthetic approval remains open.'

function compareTiledView(label: string = tiledView.label): string {
  return ` Compare the ${label}.`
}

export function workingEditionPlateCaption(caption: string): string {
  return caption.endsWith(timberCaptionEnd)
    ? caption.slice(0, -timberCaptionEnd.length) + compareTiledView()
    : caption
}

function replaceOnce(markdown: string, marker: string, replacement: string, description: string): string {
  if (markdown.split(marker).length !== 2) throw new Error(`Expected one Working Edition ${description}`)
  return markdown.replace(marker, () => replacement)
}

// The website reuses the manuscript without print-only figures. Retarget only the composed book.
export function linkWorkingEditionPlates(entryId: string, markdown: string): string {
  if (entryId === 'readers-guide') {
    for (const { label, prose, plate } of plateLinks) {
      markdown = replaceOnce(markdown, `[${label}](part-iv.md#${prose})`, `[${label}](part-iv.md#${plate})`, `reader link for ${label}`)
    }
  }

  if (entryId === 'part-iv') {
    for (const { asset, plate } of [...plateLinks, tiledView]) {
      const marker = `data-plate-image="../../publication/current/${asset}.svg">\n<header class="hk-plate-header"><p class="hk-plate-title"`
      const id = `id="${plate}"`
      if (markdown.includes(id)) throw new Error(`Duplicate Working Edition plate anchor ${plate}`)
      markdown = replaceOnce(markdown, marker, `${marker} ${id}`, `plate for ${asset}`)
    }

    markdown = replaceOnce(
      markdown,
      `${timberCaptionEnd}</p>`,
      `${compareTiledView(`<a href="#${tiledView.plate}">${tiledView.label}</a>`)}</p>`,
      'Study timber caption'
    )
  }

  return markdown
}
