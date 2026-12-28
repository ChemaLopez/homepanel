import { expect, openCatalog, test } from './fixtures'

test('la Luz ajusta el brillo local y devuelve el foco al cerrar', async ({ page }) => {
  await openCatalog(page, { entidad: 'luz' })
  const sample = page.locator('[data-capture="inicio-destacados"] [data-size="2x1"]')
  const trigger = sample.getByRole('button', { name: /Abrir detalle/ })
  await trigger.click()
  const detail = page.getByRole('dialog')
  await expect(detail.getByRole('button', { name: 'Color', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await detail.getByRole('slider', { name: 'Brillo' }).press('End')
  await expect(detail.getByText('100 %')).toBeVisible()
  await detail.getByRole('button', { name: 'Volver' }).click()
  await expect(detail).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(sample.getByText('100 %')).toBeVisible()
  await trigger.press('Enter')
  await expect(detail.getByRole('slider', { name: 'Brillo' })).toHaveValue('255')
  await page.keyboard.press('Escape')
  await expect(detail).toHaveCount(0)
})

test('el interruptor de la Luz y la apertura tienen objetivos distintos', async ({ page }) => {
  await openCatalog(page, { entidad: 'luz', superficie: 'automatico' })
  const tile = page.locator('[data-size="compacta"]')
  const power = tile.getByRole('switch')
  await expect(power).toHaveAttribute('aria-checked', 'true')
  await power.click()
  await expect(power).toHaveAttribute('aria-checked', 'false')
  await expect(tile.getByText('Apagado')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('Clima abre la misma vista por clic y por enlace directo', async ({ page }) => {
  await openCatalog(page, { entidad: 'clima', estado: 'calor' })
  const sample = page.locator('[data-capture="inicio-destacados"] [data-size="2x1"]')
  await sample.getByRole('button', { name: /Abrir detalle/ }).click()
  const detail = page.getByRole('dialog')
  await expect(detail.getByRole('button', { name: 'Calor' })).toHaveAttribute('aria-pressed', 'true')
  await detail.getByRole('button', { name: 'Subir consigna' }).click()
  await expect(detail.getByText('22.5°C', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: /Ver detalle/ }).click()
  await expect(page).toHaveURL(/vista=detalle/)
  await expect(detail.getByRole('button', { name: 'Calor' })).toHaveAttribute('aria-pressed', 'true')
  await expect(detail.getByText('22°C', { exact: true })).toBeVisible()
})

test('Clima conserva el modo y el ventilador de la muestra al apagar y encender', async ({ page }) => {
  await openCatalog(page, { entidad: 'clima', estado: 'frio', vista: 'detalle' })
  const detail = page.getByRole('dialog')
  const power = detail.getByRole('switch', { name: 'Encendido' })
  const heat = detail.getByRole('button', { name: 'Calor', exact: true })
  const fan = detail.getByRole('button', { name: 'Alta', exact: true })
  await heat.click()
  await fan.click()
  await expect(heat).toHaveAttribute('aria-pressed', 'true')
  await expect(fan).toHaveAttribute('aria-pressed', 'true')
  await power.click()
  await expect(power).toHaveAttribute('aria-checked', 'false')
  await expect(detail.getByRole('button', { name: 'Subir consigna' })).toHaveCount(0)
  await expect(fan).toHaveCount(0)
  await power.click()
  await expect(power).toHaveAttribute('aria-checked', 'true')
  await expect(heat).toHaveAttribute('aria-pressed', 'true')
  await expect(fan).toHaveAttribute('aria-pressed', 'true')
})

test('el detalle directo de Luz puede abrir la pestaña Blancos', async ({ page }) => {
  await openCatalog(page, { entidad: 'luz', estado: 'blancos', vista: 'detalle' })
  const detail = page.getByRole('dialog')
  await expect(detail.getByRole('button', { name: 'Blancos' })).toHaveAttribute('aria-pressed', 'true')
  await expect(detail.getByRole('slider', { name: 'Blanco' })).toHaveValue('3200')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('link', { name: /Ver detalle/ })).toBeFocused()
})

test('Luz conserva el color y los blancos locales al volver a abrir el detalle', async ({ page }) => {
  await openCatalog(page, { entidad: 'luz' })
  const tile = page.locator('[data-capture="inicio-destacados"] [data-size="2x1"]')
  const trigger = tile.getByRole('button', { name: /Abrir detalle/ })
  await trigger.click()
  const detail = page.getByRole('dialog')
  await detail.getByRole('button', { name: 'Muestra 4' }).click()
  await expect(detail.getByRole('slider', { name: 'Verde' })).toHaveValue('226')
  await detail.getByRole('slider', { name: 'Verde' }).press('End')
  await detail.getByRole('button', { name: 'Blancos' }).click()
  await detail.getByRole('button', { name: 'Frío' }).click()
  const white = detail.getByRole('slider', { name: 'Blanco' })
  await expect(white).toHaveValue(await white.getAttribute('max') ?? '')
  await page.getByRole('button', { name: 'Cerrar detalle' }).click({ position: { x: 10, y: 10 } })
  await expect(trigger).toBeFocused()
  await trigger.press('Enter')
  await expect(detail.getByRole('slider', { name: 'Verde' })).toHaveValue('255')
  await detail.getByRole('button', { name: 'Blancos' }).click()
  await expect(white).toHaveValue(await white.getAttribute('max') ?? '')
})

test('Luz limita los controles a las capacidades y a la disponibilidad de la muestra', async ({ page }) => {
  const detail = page.getByRole('dialog')
  await openCatalog(page, { entidad: 'luz', estado: 'efectos', vista: 'detalle' })
  await detail.getByRole('button', { name: 'Efecto: Fijo >' }).click()
  await expect(detail.getByRole('button', { name: 'Efecto: Suave >' })).toBeVisible()
  await openCatalog(page, { entidad: 'luz', estado: 'solo-brillo', vista: 'detalle' })
  await expect(detail.getByRole('slider')).toHaveCount(1)
  await expect(detail.getByRole('slider', { name: 'Brillo' })).toBeVisible()
  for (const estado of ['no-disponible', 'sin-conexion']) {
    await openCatalog(page, { entidad: 'luz', estado, vista: 'detalle' })
    await expect(detail.getByText('No disponible')).toBeVisible()
    await expect(detail.getByRole('slider')).toHaveCount(0)
    await expect(detail.getByRole('switch')).toHaveCount(0)
  }
})

for (const [item, state, reading] of [
  ['temperatura', 'cero', '0 °C'], ['humedad', 'cero', '0 %'], ['ventana', 'abierta', 'Abierta'],
] as const) {
  test(`${item} es una lectura sin apertura de detalle`, async ({ page }) => {
    await openCatalog(page, { entidad: item, vista: 'detalle' })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Abrir detalle/ })).toHaveCount(0)
    await expect(page.locator('[data-capture="automatico"] [data-size]')).toHaveCount(3)
    if (item === 'ventana') await expect(page.locator('[data-capture="automatico"]').getByText('Cerrada', { exact: true })).toHaveCount(3)
    const control = page.getByRole('combobox', { name: 'Estado de muestra' })
    const automatic = page.locator('[data-capture="automatico"]')
    await control.selectOption(state)
    await expect(automatic.getByText(reading, { exact: true })).toHaveCount(3)
    await control.selectOption('sin-conexion')
    await expect(automatic.getByText('Sin conexión', { exact: true })).toHaveCount(3)
  })
}

test('muestra las 32 medidas lógicas de cada cuadrícula y las tres automáticas', async ({ page }) => {
  await openCatalog(page, { entidad: 'luz', superficie: 'inicio' })
  const home = page.getByRole('region', { name: 'Inicio' })
  await expect(home.locator('[data-size]')).toHaveCount(32)
  const first = home.locator('[data-size="1x1"] .catalog-tile')
  await expect(first).toHaveCSS('height', '106px')
  await expect(first).toHaveCSS('width', '120px')
  await openCatalog(page, { entidad: 'luz', superficie: 'habitaciones' })
  const rooms = page.getByRole('region', { name: 'Habitaciones' })
  await expect(rooms.locator('[data-size]')).toHaveCount(32)
  await expect(rooms.locator('[data-size="8x4"] .catalog-tile')).toHaveCSS('height', '368px')
  await openCatalog(page, { entidad: 'luz', superficie: 'automatico' })
  const auto = page.locator('[data-capture="automatico"]')
  await expect(auto.locator('[data-size="compacta"] .catalog-tile')).toHaveCSS('height', '180px')
  await expect(auto.locator('[data-size="vertical"] .catalog-tile')).toHaveCSS('height', '368px')
  await expect(auto.locator('[data-size="completa"] .catalog-tile')).toHaveCSS('width', '1016px')
})

test('el X50 conserva el estado en el tile compacto y muestra el tráfico al ganar espacio', async ({ page }) => {
  for (const superficie of ['inicio', 'habitaciones']) {
    await openCatalog(page, { entidad: 'router', superficie })
    const grid = page.locator('.catalog-sizes')
    await expect(grid.locator('[data-size]')).toHaveCount(32)
    const smallest = grid.locator('[data-size="1x1"]')
    const largest = grid.locator('[data-size="8x4"]')
    await expect(smallest.getByText('Conectado', { exact: true })).toBeVisible()
    await expect(smallest.getByText('Bajada')).toBeHidden()
    await expect(largest.getByText('824 KiB/s')).toBeVisible()
    await expect(largest.getByText('72 KiB/s')).toBeVisible()
  }
  await openCatalog(page, { entidad: 'router', superficie: 'automatico', estado: 'sin-trafico' })
  const auto = page.locator('[data-capture="automatico"]')
  await expect(auto.locator('[data-size]')).toHaveCount(3)
  await expect(auto.getByText('0 KiB/s', { exact: true })).toHaveCount(6)
})

test('el X50 abre el mismo detalle desde el tile y desde el enlace', async ({ page }) => {
  await openCatalog(page, { entidad: 'router' })
  const tile = page.locator('[data-capture="inicio-destacados"] [data-size="2x1"]')
  const trigger = tile.getByRole('button', { name: /Abrir detalle de Router X50/ })
  await trigger.click()
  const detail = page.getByRole('dialog', { name: 'Detalle de Router X50' })
  await expect(detail.getByText('192.0.2.42')).toBeVisible()
  await expect(detail.getByRole('heading', { name: 'Lecturas deshabilitadas' })).toBeVisible()
  await expect(detail.getByRole('button')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()

  await page.getByRole('combobox', { name: 'Estado de muestra' }).selectOption('sin-wan')
  await page.getByRole('link', { name: /Ver detalle/ }).click()
  await expect(page).toHaveURL(/entidad=router&estado=sin-wan&vista=detalle/)
  await expect(detail.getByText('WAN caída')).toBeVisible()
  await expect(detail.getByText('192.0.2.42')).toHaveCount(0)
  await expect(page.locator('.catalog-surface')).toHaveCount(0)
  await detail.getByRole('button', { name: 'Volver' }).click()
  await expect(page.getByRole('link', { name: /Ver detalle/ })).toBeFocused()

  await openCatalog(page, { entidad: 'router', estado: 'no-disponible', vista: 'detalle' })
  await expect(detail.getByText('No disponible', { exact: true })).toBeVisible()
  await page.getByRole('combobox', { name: 'Estado de muestra' }).selectOption('sin-conexion')
  await expect(detail.getByText('Sin conexión', { exact: true })).toBeVisible()
})

test('el X50 solo consulta Studio en modo real y actualiza las lecturas sin conservar valores obsoletos', async ({ page }) => {
  let requests = 0
  const ready = {
    status: 'ready', wan: 'on', externalIpDetected: true,
    down: { value: 218.5, unit: 'KiB/s' }, up: { value: 0, unit: 'KiB/s' },
    disabled: { totals: 4, packetRates: 0, uncorrectedRates: 0, network: 0, other: 0 },
  }
  let reading: typeof ready | { status: 'offline' } = ready
  await page.route('/api/ha/router', async (route) => {
    expect(route.request().method()).toBe('GET')
    requests++
    await route.fulfill({ json: reading })
  })
  await openCatalog(page, { entidad: 'router', superficie: 'automatico' })
  expect(requests).toBe(0)
  await page.getByRole('link', { name: 'Ver lecturas reales' }).click()
  await expect(page).toHaveURL(/fuente=ha/)
  const sample = page.locator('[data-size="compacta"]')
  await expect(sample.getByText('218,5 KiB/s')).toBeVisible()
  await expect(sample.getByText('0 KiB/s')).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Estado de muestra' })).toHaveCount(0)
  await sample.getByRole('button', { name: /Abrir detalle/ }).click()
  const detail = page.getByRole('dialog', { name: 'Detalle de Router X50' })
  await expect(detail.getByText('Detectada')).toBeVisible()
  await expect(detail.getByText('Totales de datos y paquetes')).toBeVisible()
  await expect(detail.getByText('Tasas de paquetes', { exact: true })).toHaveCount(0)
  reading = { status: 'offline' }
  await expect(detail.getByText('Sin conexión', { exact: true })).toBeVisible({ timeout: 8000 })
  await expect(detail.getByText('218,5 KiB/s')).toHaveCount(0)
  await expect(detail.getByText('Detectada')).toHaveCount(0)
  expect(requests).toBeGreaterThan(1)

  reading = ready
  await openCatalog(page, { entidad: 'router', fuente: 'ha', vista: 'detalle' })
  await expect(detail.getByText('Detectada')).toBeVisible()
  await page.getByRole('link', { name: 'Ver muestra' }).click()
  await expect(detail.getByText('192.0.2.42')).toBeVisible()

  reading = { ...ready, down: { value: 305175.78, unit: 'KiB/s' } }
  await openCatalog(page, { entidad: 'router', fuente: 'ha', superficie: 'habitaciones', filas: '2' })
  const down = page.locator('[data-size="2x2"] [data-direction="down"] dd')
  await expect(down).toHaveText('305176 KiB/s')
  expect(await down.evaluate((metric) => {
    const text = document.createRange()
    text.selectNodeContents(metric)
    const bounds = text.getBoundingClientRect()
    const box = metric.parentElement!.getBoundingClientRect()
    return bounds.right <= box.right && bounds.bottom <= box.bottom
  })).toBe(true)
})
