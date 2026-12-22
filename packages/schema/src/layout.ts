import { z } from 'zod'
export const layout = z.object({
  column: z.int().min(0),
  row: z.int().min(0),
  columns: z.int().min(1).max(8),
  rows: z.int().min(1).max(4),
})
export type Layout = z.infer<typeof layout>

/** La zona editable comienza justo debajo de la cabecera de 62 píxeles. */
export function pixels(l: Layout) {
  return {
    left: 4 + l.column * 128,
    top: 4 + l.row * 114,
    width: l.columns * 128 - 8,
    height: l.rows * 114 - 8,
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
