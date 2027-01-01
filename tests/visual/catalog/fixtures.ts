import { expect, test as base, type Locator, type Page, type TestInfo } from '@playwright/test'

const catalogRoute = /^\/catalogo\/(?:luz|clima|ventana|temperatura|humedad|router|impresora)\/?$/

export const test = base.extend<{ catalogNetwork: void }>({
  catalogNetwork: [async ({ context, baseURL }, use) => {
    const unexpected: string[] = []
    await context.route('**/*', (request) => {
      const { origin, pathname } = new URL(request.request().url())
      if (origin === baseURL && (catalogRoute.test(pathname) || pathname.startsWith('/_astro/') || pathname === '/favicon.svg'))
        return request.continue()
      unexpected.push(pathname)
      return request.abort()
    })
    await use()
    expect(unexpected).toEqual([])
  }, { auto: true }],
})

export { expect }

export async function openCatalog(page: Page, params: Record<string, string> = {}) {
  await page.clock.setFixedTime(new Date('2026-12-27T16:48:00Z'))
  const { entidad = 'luz', ...filters } = params
  const query = new URLSearchParams(filters)
  await page.goto(`/catalogo/${entidad}${query.size ? '?' + query : ''}`)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  await page.addStyleTag({ content: `
    *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
  ` })
  await page.evaluate(async () => {
    const faces = await document.fonts.load('26px Panel')
    if (!faces.length) throw new Error('La fuente Panel no está disponible')
    await document.fonts.ready
    await Promise.all([...document.images].filter((image) => image.getAttribute('src')).map((image) => image.decode()))
  })
  await page.mouse.move(0, 0)
}

export async function capture(locator: Locator, name: string[], info: TestInfo, options?: { threshold: number }) {
  if (process.env.CATALOG_REVIEW === '1') {
    // Las capturas para revisión usan el directorio de resultados, separado de las baselines.
    await locator.screenshot({ path: info.outputPath(name.at(-1)! + '.png'), animations: 'disabled', caret: 'hide', scale: 'css' })
    return
  }
  if (process.platform !== 'linux' || process.arch !== 'x64') {
    throw new Error('Usa el contenedor Linux amd64 documentado para comparar o actualizar las baselines.')
  }
  await expect(locator).toHaveScreenshot([...name.slice(0, -1), name.at(-1)! + '.png'], options)
}
