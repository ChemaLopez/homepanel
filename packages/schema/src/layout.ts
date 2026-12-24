import { z } from 'zod'
export const layout = z.object({
  column: z.int().min(0),
  row: z.int().min(0),
  columns: z.int().min(1).max(8),
  rows: z.int().min(1).max(4),
})
export type Layout = z.infer<typeof layout>

/** La zona editable comienza justo debajo de la cabecera de 62 píxeles. */
export function pixels(l: Layout, frame = pageFrame(), offset = 0) {
  const step = (456 - offset) / 4
  return {
    left: frame.left + 4 + l.column * frame.cell,
    top: offset + 4 + l.row * step,
    width: l.columns * frame.cell - 8,
    height: l.rows * step - 8,
  }
}
export function fits(l: Layout, occupied: Layout[]) {
  return (
    layout.safeParse(l).success &&
    l.column + l.columns <= 8 &&
    l.row + l.rows <= 4 &&
    !occupied.some(
      (b) =>
        l.column < b.column + b.columns &&
        b.column < l.column + l.columns &&
        l.row < b.row + b.rows &&
        b.row < l.row + l.rows,
    )
  )
}
export function vacant(occupied: Layout[], columns = 2, rows = 1) {
  for (let row = 0; row < 4; row++)
    for (let column = 0; column < 8; column++) {
      const l = { column, row, columns, rows }
      if (fits(l, occupied)) return l
    }
}

// El desplazamiento entre dos posiciones de reposo se obtiene de los dos
// márgenes. Así la tarjeta que asoma tiene su ancho definitivo al deslizar.
export function pageFrame(index = 0, count = 1) {
  const left = index > 0 ? 32 : 0
  const right = index + 1 < count ? 32 : 0
  return { left, cell: (1024 - left - right) / 8, stride: 1024 - 2 * 32 }
}
type PageList = { homePage: string; pages: { id: string }[] }
export function pageOrder(doc: PageList) {
  return [doc.homePage, ...doc.pages.map((p) => p.id).filter((k) => k !== doc.homePage)]
}
export function homeFrame(doc: PageList, id: string) {
  return pageFrame(pageOrder(doc).indexOf(id), doc.pages.length)
}

export function roomLayout(
  sizes: (Pick<Layout, 'columns' | 'rows'> | undefined)[],
  slots?: number,
) {
  const custom = !slots && sizes.some(Boolean)
  const pages: Layout[][] = []
  const placements = sizes.map((size, i) => {
    if (!custom) {
      const index = i % 4
      const count = slots ?? Math.min(4, sizes.length - i + index)
      const tall = count < 3 || (count === 3 && index === 0)
      const layout = {
        column: (count === 3 ? index !== 0 : index % 2 === 1) ? 4 : 0,
        row: (count === 3 ? index === 2 : index >= 2) ? 2 : 0,
        columns: count === 1 ? 8 : 4,
        rows: tall ? 4 : 2,
      }
      return { page: Math.floor(i / 4), layout, count }
    }
    const { columns, rows } = size ?? { columns: 4, rows: 2 }
    let page = Math.max(0, pages.length - 1)
    let layout = vacant(pages[page] ?? [], columns, rows)
    if (!layout) {
      page++
      layout = { column: 0, row: 0, columns, rows }
    }
    ;(pages[page] ??= []).push(layout)
    return { page, layout, count: columns === 8 && rows === 4 ? 1 : 4 }
  })
  const total = (placements.at(-1)?.page ?? 0) + 1
  return placements.map((p) => ({
    ...p,
    total,
    bounds: pixels(p.layout, pageFrame(p.page, total), 80),
  }))
}
