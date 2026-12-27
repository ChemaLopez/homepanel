import { pixels, roomLayout } from '@homepanel/schema'

export const gridRows = [1, 2, 3, 4] as const
export type GridRow = (typeof gridRows)[number]
export type Surface = 'inicio' | 'habitaciones' | 'automatico'

const grid = gridRows.map((rows) => Array.from({ length: 8 }, (_, index) => {
  const columns = index + 1
  return { column: 0, row: 0, columns, rows, id: `${columns}x${rows}`, label: `${columns} × ${rows}` }
}))

export function gridSamples(surface: 'inicio' | 'habitaciones', rows: GridRow) {
  return grid[rows - 1]!.map((sample) => {
    const placement = surface === 'habitaciones' ? roomLayout([sample])[0] : undefined
    return { ...sample, bounds: placement?.bounds ?? pixels(sample), count: placement?.count ?? 1 }
  })
}

export const homeExamples = [gridSamples('inicio', 1)[1]!, gridSamples('inicio', 2)[1]!, gridSamples('inicio', 2)[3]!]
export const automaticSamples = [
  { id: 'compacta', label: 'Compacta', slots: 4 },
  { id: 'vertical', label: 'Vertical', slots: 2 },
  { id: 'completa', label: 'Completa', slots: 1 },
].map(({ id, label, slots }) => {
  const { layout, bounds, count } = roomLayout(Array(slots).fill(undefined), slots)[0]!
  return { ...layout, id, label, bounds, count }
})

export type CatalogSize = (typeof automaticSamples)[number]
