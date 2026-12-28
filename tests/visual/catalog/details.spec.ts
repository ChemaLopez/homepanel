import { capture, expect, openCatalog, test } from './fixtures'

const details = [
  { item: 'luz', states: ['rgb', 'blancos', 'efectos', 'solo-brillo', 'apagada', 'no-disponible'] },
  { item: 'clima', states: ['frio', 'calor', 'mixto', 'ventilar', 'apagado', 'no-disponible'] },
  ...(process.env.CATALOG_REVIEW === '1' ? [
    { item: 'router', states: ['conectado', 'sin-trafico', 'sin-wan', 'no-disponible', 'sin-conexion'] },
  ] : []),
] as const

test.use({ viewport: { width: 1120, height: 900 } })

for (const { item, states } of details) {
  for (const state of states) {
    test(`detalle ${item} ${state}`, async ({ page }, info) => {
      await openCatalog(page, { entidad: item, estado: state, vista: 'detalle' })
      await expect(page.getByRole('dialog')).toBeVisible()
      await capture(page.locator('[data-capture="panel"]'), ['detalles', item, state], info)
    })
  }
}
