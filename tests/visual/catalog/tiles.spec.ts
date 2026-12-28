import { catalogItems } from '@homepanel/schema'
import { capture, expect, openCatalog, test } from './fixtures'

// Los estados adicionales de Luz se revisan en el detalle. El tile usa el mismo brillo.
const detailOnlyStates = new Set(['blancos', 'efectos', 'solo-brillo'])
const surfaces = ['inicio', 'habitaciones', 'automatico'] as const
const rows = ['1', '2', '3', '4']

for (const item of catalogItems) {
  // El router y la impresora se capturan en modo de revisión mientras se aprueba su aspecto.
  if ((item.id === 'router' || item.id === 'impresora') && process.env.CATALOG_REVIEW !== '1') continue
  const contexts = surfaces.filter((surface) => item.id !== 'ventana' || surface !== 'inicio')
  for (const { id } of item.states.filter((state) => !detailOnlyStates.has(state.id))) {
    for (const surface of contexts) {
      for (const row of surface === 'automatico' ? [''] : rows.filter((row) => item.id !== 'router' || row !== '1')) {
        const name = row ? `${surface}-${row}` : surface
        test(`tile ${item.id} ${id} ${name}`, async ({ page }, info) => {
          await openCatalog(page, { entidad: item.id, estado: id, superficie: surface, filas: row })
          const group = page.locator(`[data-capture="${name}"]`)
          const count = item.id === 'temperatura'
            ? surface === 'inicio' ? 5 : row === '1' ? 5 : row === '2' ? 6 : row === '3' ? 3 : 2
            : row ? (item.id === 'router' ? 7 : 8) : 3
          await expect(group.locator('[data-size]')).toHaveCount(count)
          await capture(group, ['tiles', item.id, id, name], info)
        })
      }
    }
  }
}

test('tile ambiente con temperatura y humedad', async ({ page }, info) => {
  await openCatalog(page, { entidad: 'temperatura', superficie: 'ambiente' })
  const group = page.locator('[data-capture="ambiente"] .catalog-tile')
  await expect(group.getByText('22.5 °C')).toBeVisible()
  await expect(group.getByText('48 %')).toBeVisible()
  await capture(group, ['tiles', 'ambiente'], info)
})
