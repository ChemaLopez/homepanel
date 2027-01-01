import { catalogItems } from '@homepanel/schema'
import { capture, expect, openCatalog, test } from './fixtures'

// Los estados adicionales de Luz se revisan en el detalle. El tile usa el mismo brillo.
const detailOnlyStates = new Set(['blancos', 'efectos', 'solo-brillo'])
const modes = ['personalizados', 'automatico'] as const
const rows = [1, 2, 3, 4]
const automaticSizes = ['compacta', 'vertical', 'completa']

for (const item of catalogItems) {
  // El router y la impresora se capturan en modo de revisión mientras se aprueba su aspecto.
  if ((item.id === 'router' || item.id === 'impresora') && process.env.CATALOG_REVIEW !== '1') continue
  // Temperatura admite los tamaños personalizados de al menos 472 × 180 px.
  const firstColumn = item.id === 'temperatura' ? 4 : item.id === 'router' ? 2 : 1
  const firstRow = item.id === 'temperatura' || item.id === 'router' ? 2 : 1
  for (const { id } of item.states.filter((state) => !detailOnlyStates.has(state.id))) {
    for (const mode of modes) {
      for (const row of mode === 'automatico' ? [undefined] : rows.filter((row) => row >= firstRow)) {
        const name = row ? `${mode}-${row}` : mode
        const baseline = row ? `habitaciones-${row}` : mode
        const sizes = row ? Array.from({ length: 9 - firstColumn }, (_, index) => `${firstColumn + index}x${row}`) : automaticSizes
        test(`tile ${item.id} ${id} ${name}`, async ({ page }, info) => {
          await openCatalog(page, { entidad: item.id, estado: id, muestra: mode, ...(row && { filas: String(row) }) })
          const group = page.locator(`[data-capture="${name}"]`)
          const specimens = group.locator('[data-size]')
          await expect(specimens).toHaveCount(sizes.length)
          expect(await specimens.evaluateAll((elements) => elements.map((element) => element.getAttribute('data-size')))).toEqual(sizes)
          await capture(group, ['tiles', item.id, id, baseline], info)
        })
      }
    }
  }
}

test('Temperatura no ofrece tamaños personalizados de una fila', async ({ page }) => {
  await openCatalog(page, { entidad: 'temperatura', muestra: 'personalizados', filas: '1' })
  await expect(page.getByRole('region', { name: 'Tamaños del componente' }).locator('[data-size]')).toHaveCount(0)
})
