import { catalogItems } from '@homepanel/schema'
import { capture, expect, openCatalog, test } from './fixtures'

// Los estados adicionales de Luz se revisan en el detalle. El tile usa el mismo brillo.
const detailOnlyStates = new Set(['blancos', 'efectos', 'solo-brillo'])
const modes = ['personalizados', 'automatico'] as const
const rows = ['1', '2', '3', '4']

for (const item of catalogItems) {
  // El router y la impresora se capturan en modo de revisión mientras se aprueba su aspecto.
  if ((item.id === 'router' || item.id === 'impresora') && process.env.CATALOG_REVIEW !== '1') continue
  for (const { id } of item.states.filter((state) => !detailOnlyStates.has(state.id))) {
    for (const mode of modes) {
      for (const row of mode === 'automatico' ? [''] : rows.filter((row) => item.id !== 'router' || row !== '1')) {
        const name = row ? `${mode}-${row}` : mode
        const baseline = row ? `habitaciones-${row}` : mode
        test(`tile ${item.id} ${id} ${name}`, async ({ page }, info) => {
          await openCatalog(page, { entidad: item.id, estado: id, muestra: mode, filas: row })
          const group = page.locator(`[data-capture="${name}"]`)
          const count = item.id === 'temperatura'
            ? row === '1' ? 5 : row === '2' ? 6 : row === '3' ? 3 : row === '4' ? 2 : 3
            : row ? (item.id === 'router' ? 7 : 8) : 3
          await expect(group.locator('[data-size]')).toHaveCount(count)
          await capture(group, ['tiles', item.id, id, baseline], info)
        })
      }
    }
  }
}
