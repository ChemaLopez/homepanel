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
    if (item === 'ventana') {
      await expect(page).toHaveURL(/\/catalogo\/ventana\?.*estado=abierta/)
      const scale = page.getByRole('button', { name: 'Escala 1:1' })
      await scale.click()
      await expect(scale).toHaveAttribute('aria-pressed', 'true')
      await expect(automatic.locator('.catalog-scale').last()).toHaveCSS('overflow-x', 'auto')
    }
    await control.selectOption('sin-conexion')
    await expect(automatic.getByText('Sin conexión', { exact: true })).toHaveCount(3)
  })
}

test.describe('SSR de Ventana', () => {
  test.use({ javaScriptEnabled: false })

  test('el enlace del catálogo sirve la ficha y su estado sin JavaScript', async ({ page }) => {
    await page.goto('/catalogo')
    await page.getByRole('link', { name: 'Ventana', exact: true }).click()
    await expect(page).toHaveURL(/\/catalogo\/ventana$/)
    await expect(page.getByRole('link', { name: 'Ventana', exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(page.locator('astro-island')).toHaveCount(1)
    await expect(page.locator('astro-island').getByRole('heading', { name: 'Ventana', exact: true })).toBeVisible()
    await expect(page.locator('[data-capture="automatico"]').getByText('Cerrada', { exact: true })).toHaveCount(3)

    await page.goto('/catalogo/ventana?estado=abierta&superficie=habitaciones&filas=2')
    await expect(page.getByRole('combobox', { name: 'Estado de muestra' })).toHaveValue('abierta')
    await expect(page.locator('.catalog-sizes')).toHaveAttribute('open', '')
    await expect(page.locator('[data-capture="habitaciones-2"]').getByText('Abierta', { exact: true })).toHaveCount(8)
    await expect(page.locator('[data-capture="habitaciones-1"], [data-capture="automatico"]')).toHaveCount(0)
  })
})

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

test('el Router conserva el estado en el tile compacto y muestra el tráfico al ganar espacio', async ({ page }) => {
  for (const superficie of ['inicio', 'habitaciones']) {
    await openCatalog(page, { entidad: 'router', superficie })
    await expect(page.getByRole('heading', { name: 'Router', exact: true })).toBeVisible()
    const grid = page.locator('.catalog-sizes')
    await expect(grid.locator('[data-size]')).toHaveCount(21)
    const smallest = grid.locator('[data-size="2x2"]')
    const largest = grid.locator('[data-size="8x4"]')
    await expect(smallest.getByText('Router', { exact: true })).toBeVisible()
    await expect(smallest.getByText('Conectado', { exact: true })).toBeVisible()
    await expect(smallest.getByText('824 KiB/s')).toBeVisible()
    await expect(largest.getByText('824 KiB/s')).toBeVisible()
    await expect(largest.getByText('72 KiB/s')).toBeVisible()
  }
  await openCatalog(page, { entidad: 'router', superficie: 'automatico', estado: 'sin-trafico' })
  const auto = page.locator('[data-capture="automatico"]')
  await expect(auto.locator('[data-size]')).toHaveCount(3)
  await expect(auto.getByText('0 KiB/s', { exact: true })).toHaveCount(6)
})

test('el tráfico aprovecha el ancho y la altura de los tiles grandes del Router', async ({ page }) => {
  for (const superficie of ['inicio', 'habitaciones']) {
    await openCatalog(page, { entidad: 'router', superficie })
    for (const size of ['6x2', '7x2', '8x2', '3x3', '3x4']) {
      const tile = page.locator(`[data-size="${size}"] .catalog-tile`)
      const geometry = await tile.evaluate((element) => {
        const bounds = element.getBoundingClientRect()
        const metric = element.querySelector('[data-direction="down"]')!
        const traffic = metric.parentElement!.getBoundingClientRect()
        const value = metric.querySelector('dd')!
        const artwork = element.querySelector('img')!.getBoundingClientRect()
        const title = document.createRange()
        title.selectNodeContents(element.querySelector('[data-status]')!.previousElementSibling!)
        return {
          width: traffic.width / bounds.width,
          height: traffic.height / bounds.height,
          position: (traffic.top - bounds.top) / bounds.height,
          valueSize: parseFloat(getComputedStyle(value).fontSize),
          artworkBefore: artwork.right < traffic.left,
          artworkAbove: artwork.bottom <= traffic.top,
          titleLines: title.getClientRects().length,
        }
      })
      expect(geometry.valueSize).toBeGreaterThanOrEqual(34)
      if (size.endsWith('x2')) {
        expect(geometry.artworkBefore).toBe(true)
        expect(geometry.width).toBeGreaterThan(0.5)
        expect(geometry.height).toBeGreaterThan(0.65)
        expect(geometry.titleLines).toBe(1)
      } else {
        expect(geometry.artworkAbove).toBe(true)
        expect(geometry.width).toBeGreaterThan(0.85)
        expect(geometry.position).toBeGreaterThan(0.48)
      }
    }
  }
})

test('el Router muestra la ficha al abrir un enlace antiguo de detalle', async ({ page }) => {
  await openCatalog(page, { entidad: 'router', vista: 'detalle' })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Ver detalle/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Abrir detalle/ })).toHaveCount(0)
  await expect(page.locator('[data-capture="inicio-destacados"] [data-size="2x2"]')).toBeVisible()
})

test('la Impresora muestra el estado y los dos cartuchos en todos sus tamaños', async ({ page }) => {
  await openCatalog(page, { entidad: 'impresora', vista: 'detalle' })
  await expect(page.getByRole('heading', { name: 'Impresora', exact: true })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Ver detalle/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Abrir detalle/ })).toHaveCount(0)
  for (const superficie of ['inicio', 'habitaciones']) {
    await openCatalog(page, { entidad: 'impresora', estado: 'tinta-baja', superficie })
    const sizes = page.locator('.catalog-sizes [data-size]')
    await expect(sizes).toHaveCount(32)
    await expect(sizes.getByText('Conectada', { exact: true })).toHaveCount(32)
    await expect(sizes.getByText('84 %', { exact: true })).toHaveCount(32)
    await expect(sizes.locator('[data-cartridge="black"][data-low]').getByText('7 %', { exact: true })).toHaveCount(32)
    for (const size of ['1x1', '2x1']) {
      const tile = page.locator(`[data-size="${size}"] [data-layout]`)
      expect(await tile.evaluate((element) => {
        const bounds = element.getBoundingClientRect()
        return [...element.querySelectorAll('[data-cartridge]')].every((ink) => {
          const reading = ink.getBoundingClientRect()
          return reading.bottom <= bounds.bottom - 3 && reading.right <= bounds.right
        })
      })).toBe(true)
    }
  }
  await openCatalog(page, { entidad: 'impresora', estado: 'sin-conexion', superficie: 'automatico' })
  const automatic = page.locator('[data-capture="automatico"]')
  await expect(automatic.locator('[data-size]')).toHaveCount(3)
  await expect(automatic.getByText('Sin conexión', { exact: true })).toHaveCount(3)
  await expect(automatic.getByText('—', { exact: true })).toHaveCount(6)
})

test('el Router solo consulta Studio en modo real y actualiza las lecturas sin conservar valores obsoletos', async ({ page }) => {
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
  await expect(sample.getByText('Router', { exact: true })).toBeVisible()
  await expect(sample.getByText('218,5 KiB/s')).toBeVisible()
  await expect(sample.getByText('0 KiB/s')).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Estado de muestra' })).toHaveCount(0)
  reading = { status: 'offline' }
  await expect(sample.getByText('Sin conexión', { exact: true })).toBeVisible({ timeout: 8000 })
  await expect(sample.getByText('218,5 KiB/s')).toHaveCount(0)
  expect(requests).toBeGreaterThan(1)

  reading = { ...ready, down: { value: 305175.78, unit: 'KiB/s' } }
  for (const [superficie, filas, size] of [
    ['habitaciones', '2', '2x2'], ['habitaciones', '3', '3x3'], ['inicio', '2', '6x2'],
  ] as const) {
    await openCatalog(page, { entidad: 'router', fuente: 'ha', superficie, filas })
    const down = page.locator(`[data-size="${size}"] [data-direction="down"] dd`)
    await expect(down).toHaveText('305176 KiB/s')
    expect(await down.evaluate((metric) => {
      const text = document.createRange()
      text.selectNodeContents(metric)
      const bounds = text.getBoundingClientRect()
      const box = metric.parentElement!.getBoundingClientRect()
      return bounds.right <= box.right && bounds.bottom <= box.bottom
    })).toBe(true)
  }
})
