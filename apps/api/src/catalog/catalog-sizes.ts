import { roomLayout } from '@homepanel/schema'

export const gridRows = [1, 2, 3, 4] as const
export type GridRow = (typeof gridRows)[number]
export type CatalogMode = 'personalizados' | 'automatico'

const grid = gridRows.map((rows) => Array.from({ length: 8 }, (_, index) => {
  const columns = index + 1
  return { column: 0, row: 0, columns, rows, id: `${columns}x${rows}`, label: `${columns} × ${rows}` }
}))

export function gridSamples(rows: GridRow) {
  return grid[rows - 1]!.map((sample) => {
    const placement = roomLayout([sample])[0]!
    return { ...sample, bounds: placement.bounds, count: placement.count }
  })
}

export const customSamples = gridRows.flatMap((rows) => gridSamples(rows))
export const featuredSamples = [gridSamples(1)[1]!, gridSamples(2)[1]!, gridSamples(2)[3]!]
export const automaticSamples = [
  { id: 'compacta', label: 'Compacta', slots: 4 },
  { id: 'vertical', label: 'Vertical', slots: 2 },
  { id: 'completa', label: 'Completa', slots: 1 },
].map(({ id, label, slots }) => {
  const { layout, bounds, count } = roomLayout(Array(slots).fill(undefined), slots)[0]!
  return { ...layout, id, label, bounds, count }
})

export type CatalogSize = (typeof automaticSamples)[number] | (ReturnType<typeof gridSamples>)[number]
