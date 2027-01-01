import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
import { ReadingTile } from '../apps/api/src/entities/shared/reading-tile.ts'
import { readingLayout } from '@homepanel/schema/reading-layout'
import { climateDetail, lightDetail } from '@homepanel/schema/detail-layout'
import { roomReadingFace } from '@homepanel/schema/room-card'
import { catalogExample, catalogItems, exampleDocument, panelDocument, panelModel, readingCardProps, roomAppearance, samplePage, simulateCatalogAction, workingPanelDocument } from '@homepanel/schema'
import { cards, hasDetail } from '@homepanel/schema/domain/card.ts'
import { generate } from '../apps/api/src/server/generator/generate.ts'
import { readSettings } from '../apps/api/src/server/generator/settings.ts'
import { persistWorkingCopy, restoreWorkingCopy, useEditor } from '../apps/api/src/configurator/store/editor.ts'
import { LightConfigSchema as lightConfig } from '../apps/api/src/entities/light/light.contract.ts'
import { LightFixture as lightFixture } from '../apps/api/src/entities/light/light.fixtures.ts'
import { lightBindingValue, normalizeLightState } from '../apps/api/src/entities/light/light.logic.ts'
import { ClimateConfigSchema as climateConfig } from '../apps/api/src/entities/climate/climate.contract.ts'
import { ClimateFixture as climateFixture } from '../apps/api/src/entities/climate/climate.fixtures.ts'
import { climateBindingValue, normalizeClimateState as normalizeClimate, climateStepTemperature } from '../apps/api/src/entities/climate/climate.logic.ts'
import { TemperatureConfigSchema as temperatureConfig } from '../apps/api/src/entities/temperature/temperature.contract.ts'
import { TemperatureFixture as temperatureFixture } from '../apps/api/src/entities/temperature/temperature.fixtures.ts'
import { HumidityConfigSchema as humidityConfig } from '../apps/api/src/entities/humidity/humidity.contract.ts'
import { HumidityFixture as humidityFixture } from '../apps/api/src/entities/humidity/humidity.fixtures.ts'
import { WindowConfigSchema as windowConfig } from '../apps/api/src/entities/window/window.contract.ts'
import { WindowFixture as windowFixture } from '../apps/api/src/entities/window/window.fixtures.ts'
import { RouterMetadata } from '../apps/api/src/entities/router/router.contract.ts'
import { RouterFixture as routerFixture } from '../apps/api/src/entities/router/router.fixtures.ts'
import { normalizeRouterState } from '../apps/api/src/entities/router/router.logic.ts'
import { liveRouterState } from '../apps/api/src/entities/router/router.live.ts'
import { PrinterMetadata } from '../apps/api/src/entities/printer/printer.contract.ts'
import { PrinterFixture as printerFixture } from '../apps/api/src/entities/printer/printer.fixtures.ts'
import { normalizePrinterState } from '../apps/api/src/entities/printer/printer.logic.ts'

test('El frontend respeta las fronteras de dependencias entre sus capas', () => {
  const root = fileURLToPath(new URL('../apps/api/src/', import.meta.url))
  const entries = ['entities', 'catalog', 'configurator', 'panel-preview', 'api-client'].flatMap((area) =>
    readdirSync(join(root, area), { recursive: true }).map((entry) => join(area, entry)),
  )
  const areas = {
    catalog: ['catalog', 'entities', 'api-client', 'panel-preview'],
    configurator: ['configurator', 'entities', 'api-client', 'panel-preview'],
    'panel-preview': ['panel-preview', 'entities'],
    'api-client': ['api-client'],
  }
  const packages = {
    entities: ['react'],
    catalog: ['react', '@homepanel/schema'],
    configurator: ['react', '@homepanel/schema', '@dnd-kit/core', 'zustand'],
    'panel-preview': ['react', '@homepanel/schema'],
    'api-client': ['@homepanel/schema', 'zod'],
  }
  const printerArt = resolve(root, '../../../firmware/assets/icons/panel/hero_printer.svg')
  const draftBridge = resolve(root, 'catalog/add-card-to-draft.ts')
  const editorStore = resolve(root, 'configurator/store/editor.ts')
  const resolveOptions = { moduleResolution: ts.ModuleResolutionKind.Bundler }
  for (const entry of entries) {
    if (!/\.(ts|tsx|css)$/.test(entry)) continue
    const [area, folder] = entry.split(sep)
    const file = join(root, entry)
    const code = readFileSync(file, 'utf8')
    if (entry.endsWith('.css')) {
      if (area === 'entities') {
        assert(entry.endsWith('.module.css'), entry)
        assert.doesNotMatch(code, /@import\b|:global\b/, entry)
      }
      continue
    }

    const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true)
    function checkImport(specifier) {
      assert(specifier && ts.isStringLiteralLike(specifier), `Importación no literal en ${entry}`)
      const { text } = specifier
      const message = `${entry} → ${text}`
      if (text.startsWith('.')) {
        const [path] = text.split('?')
        const candidate = resolve(dirname(file), path)
        const resolved = ts.sys.fileExists(candidate) ? candidate
          : ts.resolveModuleName(path, file, resolveOptions, ts.sys).resolvedModule?.resolvedFileName
        assert(resolved, message)
        const target = realpathSync(resolved)
        const [targetArea, targetFolder, targetEntry, ...nested] = relative(root, target).split(sep)
        if (area === 'entities') {
          assert(targetArea === 'entities' && (targetFolder === folder || targetFolder === 'shared'), message)
        } else {
          assert(areas[area].includes(targetArea) || (area === 'catalog' && target === printerArt) ||
            (file === draftBridge && target === editorStore), message)
          if (targetArea === 'entities') assert(targetEntry === 'index.ts' && nested.length === 0, message)
        }
      } else {
        const [scope, name] = text.split('/')
        const packageName = scope.startsWith('@') ? scope + '/' + name : scope
        const sharedSchema = area === 'entities' && folder === 'shared' && packageName === '@homepanel/schema'
        assert(packages[area].includes(packageName) || sharedSchema, message)
      }
    }
    function visit(node) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier)
        checkImport(node.moduleSpecifier)
      if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) checkImport(node.argument.literal)
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) checkImport(node.arguments[0])
      if (area !== 'api-client' && (ts.isCallExpression(node) || ts.isNewExpression(node))) {
        const callee = node.expression
        const name = ts.isPropertyAccessExpression(callee) ? callee.name : callee
        if (ts.isIdentifier(name))
          assert(!['fetch', 'EventSource', 'XMLHttpRequest'].includes(name.text), `Usa api-client desde ${entry}`)
      }
      assert(!ts.isImportEqualsDeclaration(node), `Usa importaciones ESM en ${entry}`)
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
})

test('El catálogo puede añadir componentes genéricos sin enlazarlos a una entidad', () => {
  const doc = panelDocument.parse({ id: 'draft', name: 'Borrador', version: 3, hardware: 'waveshare-7b', homePage: 'home', pages: [{ id: 'home', name: 'Inicio', components: [] }] })
  useEditor.setState({ doc, page: 'home', past: [], future: [], note: '', selected: undefined })
  for (const type of ['light-card', 'climate', 'temperature', 'humidity']) {
    useEditor.getState().addUnbound(type)
    const tile = useEditor.getState().doc.pages[0].components.at(-1)
    assert.equal(tile.type, type)
    assert.deepEqual(tile.bindings, {})
  }
})

test('El borrador genérico sobrevive a la navegación entre catálogo y configurador', () => {
  const values = new Map()
  globalThis.window = { sessionStorage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) } }
  try {
    const doc = panelDocument.parse({ id: 'draft', name: 'Borrador', version: 3, hardware: 'waveshare-7b', homePage: 'home', pages: [{ id: 'home', name: 'Inicio', components: [] }] })
    useEditor.setState({ doc, page: 'home', past: [], future: [], note: '', selected: undefined })
    useEditor.getState().addUnbound('light-card')
    const draft = useEditor.getState().doc
    assert.equal(workingPanelDocument.safeParse(draft).success, true)
    assert.equal(panelDocument.safeParse(draft).success, false)
    persistWorkingCopy()
    useEditor.setState({ doc, page: 'home', note: '' })
    assert.equal(restoreWorkingCopy(), true)
    assert.equal(useEditor.getState().doc.pages[0].components[0].type, 'light-card')
    assert.deepEqual(useEditor.getState().doc.pages[0].components[0].bindings, {})
  } finally {
    delete globalThis.window
  }
})

test('Las tarjetas React y LVGL comparten las caras de Inicio en los 32 tamaños', () => {
  const doc = exampleDocument()
  const configs = { 'light-card': lightConfig, temperature: temperatureConfig, humidity: humidityConfig, climate: climateConfig }
  for (const [kind, parseConfig] of Object.entries(configs)) {
    const source = doc.pages.flatMap((page) => page.components).find((card) => card.type === kind)
    assert(source, kind)
    for (let columns = 1; columns <= 8; columns++) {
      for (let rows = 1; rows <= 4; rows++) {
        const card = { ...source, layout: { column: 0, row: 0, columns, rows } }
        assert.deepEqual(parseConfig.parse(card), card)
        const sample = samplePage(doc, card)
        const props = readingCardProps(card)
        const view = readingLayout(kind, props)
        const images = view.face ? { [view.face.picture]: '/icons/' + view.face.picture + '.svg' } : {}
        const html = renderToStaticMarkup(createElement(ReadingTile, { ...view, value: '0', images }))
        assert.match(html, /0<\//)
        if (view.face) assert(html.includes('src="' + images[view.face.picture] + '"'))
        const { fields } = panelModel(sample.selection, sample).records.find(({ table }) => table === 'components')
        assert(html.includes(view.label))
        assert.deepEqual(fields.slice(1, 5), Object.values(view.bounds))
        assert.equal(fields[15], Number.parseInt(view.background.slice(1), 16))
        assert.equal(fields[16], view.radius)
        assert.deepEqual(fields[17], view.face ? [
          view.face.left, view.face.textWidth, view.face.titleY, view.face.valueY,
          Number.parseInt(view.face.titleColor.slice(1), 16),
          Number.parseInt(view.face.valueColor.slice(1), 16),
          view.face.digits, view.face.iconX, view.face.iconY, { image: view.face.picture },
        ] : [])
      }
    }
  }
})

test('Las lecturas de Inicio respetan el atributo vinculado y los valores cero', () => {
  const lamp = { ...lightFixture('rgb').entity, brightness: 0 }
  assert.equal(lightBindingValue(lamp, 'brightness', true), '0 %')
  assert.equal(lightBindingValue(lamp, undefined, false), 'Encendido')
  assert.equal(lightBindingValue({ ...lamp, brightness: null }, 'brightness', true), '--')
  const thermostat = { ...climateFixture('calor').entity, current_humidity: 0 }
  assert.equal(climateBindingValue(thermostat, 'current_temperature'), '0 °C')
  assert.equal(climateBindingValue(thermostat, 'current_humidity'), '0 %')
  assert.equal(climateBindingValue({ ...thermostat, current_temperature: null }, 'current_temperature'), 'No disponible')
})

test('El proyecto 7B incluye las posiciones de los controles de los detalles React', () => {
  const yaml = generate(exampleDocument(), readSettings('firmware/settings.example.yaml'))
  for (const [view, layout] of [['light', lightDetail], ['climate', climateDetail]]) {
    for (const [name, bounds] of Object.entries(layout))
      assert(yaml.includes('hp::' + view + '_layout.' + name + ' = {' + bounds.join(',') + '};'), name)
  }
})

test('Las caras de Habitaciones proceden del contrato React en todos sus tamaños', () => {
  const doc = exampleDocument()
  for (const slots of [1, 2, 4]) {
    const styles = panelModel(doc.selection, doc, slots).records.filter(({ table }) => table === 'room_styles')
    let migrated = 0
    for (const { fields } of styles) {
      if (!fields[12].length) continue
      migrated++
      const [, , width, height, , , , illustrated] = fields
      assert.deepEqual(fields[12], Object.values(roomReadingFace(width, height, illustrated)))
    }
    assert(migrated >= 4)
  }
})

test('Las muestras tipadas conservan capacidades, lecturas cero y acciones locales', () => {
  const fixtures = {
    luz: lightFixture, clima: climateFixture, temperatura: temperatureFixture,
    humedad: humidityFixture, ventana: windowFixture, router: routerFixture, impresora: printerFixture,
  }
  for (const item of catalogItems) {
    const exampleFor = fixtures[item.id]
    for (const { id } of item.states) {
      const example = exampleFor(id)
      const portable = catalogExample(item, id)
      assert.deepEqual(example, exampleFor(id))
      assert.deepEqual(example.entity, portable.entity)
      assert.deepEqual(example.additionalEntities, portable.additionalEntities)
      assert.deepEqual(example.tile, portable.tile)
      assert.equal(example.offline, portable.offline)
      assert.equal(example.initialTab, portable.initialTab)
    }
  }
  const rgb = lightFixture('rgb')
  assert.equal(lightConfig.safeParse({ ...rgb.tile, type: 'climate' }).success, false)
  assert.deepEqual(rgb.entity.rgb_color, [255, 145, 54])
  assert.equal(rgb.entity.brightness, 204)
  assert.deepEqual(lightFixture('solo-brillo').entity.controls, ['brightness'])
  assert.equal(lightFixture('blancos').initialTab, 'color_temp_kelvin')
  assert.equal(simulateCatalogAction(rgb.entity, { type: 'brightness', value: 0 }).brightness, 0)
  assert.equal(rgb.entity.brightness, 204)
  assert.equal(lightFixture('no-disponible').entity.state, 'unavailable')
  assert.equal(lightFixture('sin-conexion').offline, true)
  assert.equal(normalizeLightState(lightFixture('no-disponible').entity, false).status, 'unavailable')
  assert.equal(normalizeLightState(rgb.entity, true).status, 'offline')

  const climate = climateFixture('calor')
  assert.equal(climate.entity.state, 'heat')
  assert.equal(climate.entity.current_temperature, 0)
  assert.equal(simulateCatalogAction(climate.entity, { type: 'temperature', value: 22.5 }).temperature, 22.5)
  const thermostat = normalizeClimate(climate.entity, false, cards({ devices: [climate.entity] })[0])
  assert.equal(thermostat.ambient, '0°C')
  assert.equal(climateStepTemperature(thermostat, thermostat.temperature, 1), 22.5)
  assert.equal(climateStepTemperature(thermostat, thermostat.max, 1), thermostat.max)

  const window = windowFixture('cerrada')
  assert.equal(windowConfig.safeParse(window.tile).success, true)
  const contact = cards({ devices: [window.entity] })[0]
  assert.equal(contact.kind, 'contact')
  assert.equal(hasDetail(contact), false)
  assert.equal(roomAppearance(contact, 0, 4).picture, 'hero_window')
})

test('El mock del X50 agrupa cuatro lecturas, conserva el cero y separa los estados WAN', () => {
  const targets = [
    ['conectado', 'connected'], ['sin-trafico', 'connected'], ['sin-wan', 'wan-down'],
    ['no-disponible', 'unavailable'], ['sin-conexion', 'offline'],
  ]
  assert.equal(RouterMetadata.canAdd, false)
  for (const [id, status] of targets) {
    const example = routerFixture(id)
    const grouped = cards({ devices: [example.entity, ...example.additionalEntities] })
    assert.equal(grouped.length, 1)
    const [card] = grouped
    assert.equal(card.kind, 'router')
    assert.deepEqual(card.sources.map(({ entity }) => entity.metric), ['wan', 'down', 'up', 'external_ip'])
    assert.deepEqual(card.controls, [])
    const state = normalizeRouterState(example.entity, example.offline, card)
    assert.equal(state.status, status)
    if (status === 'connected') {
      assert.deepEqual(state.down, { value: id === 'sin-trafico' ? '0' : '824', unit: 'KiB/s' })
      assert.deepEqual(state.up, { value: id === 'sin-trafico' ? '0' : '72', unit: 'KiB/s' })
      assert.equal(state.externalIp, '192.0.2.42')
    } else {
      assert.equal(state.down, undefined)
      assert.equal(state.up, undefined)
      assert.equal(state.externalIp, undefined)
    }
  }
})

test('El X50 real reutiliza el estado visual y distingue velocidades pequeñas, cero y desconexión', () => {
  const disabled = { totals: 0, packetRates: 2, uncorrectedRates: 0, network: 0, other: 0 }
  const snapshot = {
    status: 'ready', wan: 'on', disabled, externalIpDetected: true,
    down: { value: 0.001, unit: 'KiB/s' }, up: { value: 0, unit: 'KiB/s' },
  }
  assert.deepEqual(liveRouterState(snapshot), {
    title: 'Router', source: 'live', status: 'connected', disabled, externalIp: 'Detectada',
    down: { value: '<0,01', unit: 'KiB/s' }, up: { value: '0', unit: 'KiB/s' },
  })
  assert.deepEqual(liveRouterState({ status: 'offline' }), {
    title: 'Router', source: 'live', status: 'offline',
  })
})

test('La impresora de ejemplo separa el estado de conexión de los dos niveles de tinta', () => {
  const targets = [
    ['lista', 'connected'], ['imprimiendo', 'printing'], ['tinta-baja', 'connected'],
    ['detenida', 'stopped'], ['no-disponible', 'unavailable'], ['sin-conexion', 'offline'],
  ]
  assert.equal(PrinterMetadata.canAdd, false)
  for (const [id, status] of targets) {
    const example = printerFixture(id)
    const grouped = cards({ devices: [example.entity, ...example.additionalEntities] })
    assert.equal(grouped.length, 1)
    const [card] = grouped
    assert.equal(card.kind, 'printer')
    assert.equal(card.name, 'Impresora')
    assert.deepEqual(card.sources.map(({ entity }) => entity.metric), ['printing', 'black', 'color'])
    assert.deepEqual(card.controls, [])
    const state = normalizePrinterState(example.entity, example.offline, card)
    assert.equal(state.status, status)
    assert.deepEqual(state.ink.map(({ label }) => label), ['Negro', 'Tricolor'])
    if (status === 'offline' || status === 'unavailable') {
      assert.deepEqual(state.ink.map(({ level }) => level), [undefined, undefined])
    } else {
      assert.deepEqual(state.ink.map(({ level }) => level), [id === 'tinta-baja' ? 7 : 68, 84])
    }
  }
  const example = printerFixture('lista')
  const ink = { ...example.additionalEntities[0], name: 'Cartucho negro', state: '0' }
  const [card] = cards({ devices: [example.entity, ink] })
  assert.deepEqual(normalizePrinterState(example.entity, false, card).ink, [
    { id: 'black', label: 'Cartucho negro', level: 0 },
  ])
})
