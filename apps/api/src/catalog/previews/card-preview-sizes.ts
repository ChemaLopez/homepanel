import { roomLayout } from '@homepanel/schema'

/** Alturas admitidas por la cuadrícula del panel, en celdas. */
export const gridRows = [1, 2, 3, 4] as const
/** Número de filas que ocupa una tarjeta en la cuadrícula. */
export type GridRow = (typeof gridRows)[number]
/** Grupo de tamaños solicitado en la URL de una ficha. */
export type CatalogMode = 'personalizados' | 'automatico'

const grid = gridRows.map((rows) => Array.from({ length: 8 }, (_, index) => {
  const columns = index + 1
  return { column: 0, row: 0, columns, rows, id: `${columns}x${rows}`, label: `${columns} × ${rows}` }
}))

/** Calcula las ocho anchuras de una fila con la misma geometría que utiliza el panel. */
export function gridSamples(rows: GridRow) {
  return grid[rows - 1]!.map((sample) => {
    const placement = roomLayout([sample])[0]!
    return { ...sample, bounds: placement.bounds, count: placement.count }
  })
}

/** Ejemplos destacados de 2 × 1, 2 × 2 y 4 × 2 celdas. */
export const featuredSamples = [gridSamples(1)[1]!, gridSamples(2)[1]!, gridSamples(2)[3]!]
/** Composiciones que calcula el panel para cuatro, dos o una tarjeta. */
export const automaticSamples = [
  { id: 'compacta', label: 'Compacta', slots: 4 },
  { id: 'vertical', label: 'Vertical', slots: 2 },
  { id: 'completa', label: 'Completa', slots: 1 },
].map(({ id, label, slots }) => {
  const { layout, bounds, count } = roomLayout(Array(slots).fill(undefined), slots)[0]!
  return { ...layout, id, label, bounds, count }
})

/** Posición y dimensiones lógicas de una muestra en el panel. */
export type CatalogSize = (typeof automaticSamples)[number] | (ReturnType<typeof gridSamples>)[number]
