import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { exampleDocument, panelModel, pixels, sampleRoom, cardExamples } from '@homepanel/schema'
import create from './dist/renderer.js'

const wasmBinary = readFileSync(new URL('./dist/renderer.wasm', import.meta.url))
async function setup(doc) {
  const renderer = await create({ wasmBinary })
  const { records, home, subscriptions } = panelModel(doc.selection, doc)
  renderer.init(records, home)
  for (const { item, slot, attribute, entity } of subscriptions) {
    const d = doc.selection.devices.find((d) => d.id === entity)
    const value = d[attribute ?? 'state']
    renderer.update(item, slot, Array.isArray(value) ? JSON.stringify(value) : String(value ?? ''))
  }
  return renderer
}
function draw(renderer, index = -1) {
  renderer.frame(32, true, 3, '14:45', index)
  // Comparar después de la transición de pulsación de LVGL.
  for (let i = 0; i < 12; i++) renderer.frame(32, true, 3, '14:45', -1)
  const image = renderer.bitmap()
  assert.equal(image?.length, 1024 * 456 * 4)
  return image.slice()
}

for (const variant of ['Brillo', 'RGB', 'Clima']) {
  test(
    variant + ' · tocar en Inicio y abrir desde el catálogo producen los mismos píxeles',
    async () => {
      const doc = exampleDocument()
      const lamp = doc.selection.devices.find((d) => d.domain === 'light')
      if (variant === 'RGB') {
        lamp.controls = ['brightness', 'color_temp_kelvin', 'rgb_color', 'effect']
        lamp.effects = ['Uno', 'Dos']
        lamp.rgb_color = [230, 0, 50]
      }
      const list = doc.pages[0].components
      const index = list.findIndex(
        (c) => c.type === (variant === 'Clima' ? 'climate' : 'light-card'),
      )
      const { left, top } = pixels(list[index].layout)
      const simulator = await setup(doc)
      const home = draw(simulator)
      simulator.pointer(left + 40, top + 40, true)
      simulator.pointer(left + 40, top + 40, false)
      const opened = draw(simulator)
      assert(simulator.detailOpen())
      assert(!Buffer.from(home).equals(opened))
      const gallery = await setup(doc)
      const detail = draw(gallery, index)
      assert(gallery.detailOpen())
      assert(Buffer.from(opened).equals(detail))
      gallery.close()
      assert(!gallery.detailOpen())
      assert(Buffer.from(draw(gallery)).equals(home))
    },
  )
}
test('LVGL abre todas las tarjetas de habitación, incluidas las de solo lectura', async () => {
  const doc = exampleDocument()
  for (const { card } of Object.values(cardExamples(doc)).flat()) {
    if (!card) continue
    const renderer = await setup(sampleRoom(doc, card, 1))
    renderer.navigate(1)
    draw(renderer)
    renderer.pointer(100, 160, true)
    renderer.pointer(100, 160, false)
    renderer.frame(32, true, 3, '14:45', -1)
    assert.equal(
      renderer.detailOpen(),
      (card.controls.length > 0 && card.kind !== 'switch') ||
        ['printer', 'router'].includes(card.kind),
      card.name,
    )
  }
})

import { navigationExample, samplePage, migrateDocument } from '@homepanel/schema'

function tap(r, x, y) {
  r.pointer(x, y, true)
  r.pointer(x, y, false)
  return draw(r)
}

function swipe(r, x, end, y = 130, ms = 280) {
  r.pointer(x, y, true)
  r.pointer(end, y, true)
  r.frame(ms, true, 3, '14:45', -1)
  r.pointer(end, y, false)
  for (let i = 0; i < 10; i++) r.frame(32, true, 3, '14:45', -1)
  return r.bitmap()?.slice()
}

test('El recorte es la tarjeta real, el arrastre sigue al dedo y no conmuta el enchufe', async () => {
  const doc = navigationExample()
  const r = await setup(doc)
  const home = draw(r)
  const outlet = panelModel(doc.selection, doc).subscriptions.find(
    (s) => s.entity === 'switch.enchufe',
  ).item
  const at = (image, x, y) => image.slice((y * 1024 + x) * 4, (y * 1024 + x + 1) * 4)
  r.pointer(660, 395, true)
  r.pointer(360, 395, true)
  r.frame(80, true, 3, '14:45', -1)
  const drag = r.bitmap()
  assert.deepEqual(at(drag, 710, 90), at(home, 1010, 90))
  r.pointer(360, 395, false)
  const middle = draw(r)
  assert.equal(r.page(), 1)
  assert.equal(r.value(outlet, 0), 'off')
  assert.deepEqual(at(home, 1010, 90), at(middle, 50, 90))
  assert.deepEqual(at(home, 975, 90), at(middle, 15, 90))
  swipe(r, 500, 310)
  assert.equal(r.page(), 1)
  swipe(r, 500, 420, 130, 48)
  assert.equal(r.page(), 2)
  swipe(r, 700, 140)
  assert.equal(r.page(), 2)
  swipe(r, 100, 460)
  assert.equal(r.page(), 1)
  r.navigate(0)
  assert.deepEqual(draw(r), home)
  swipe(r, 660, 890, 395)
  assert.equal(r.page(), 0)
  assert.equal(r.value(outlet, 0), 'off')
  tap(r, 660, 395)
  assert.equal(r.value(outlet, 0), 'on')
})

test('El robot simulado respeta el destino, la potencia y el bloqueo de navegación', async () => {
  const doc = navigationExample()
  const r = await setup(doc)
  const robot = panelModel(doc.selection, doc).subscriptions.find(
    (s) => s.entity === 'vacuum.s7',
  ).item
  draw(r)
  swipe(r, 700, 230)
  tap(r, 220, 330)
  assert(r.detailOpen())
  swipe(r, 700, 320)
  assert.equal(r.page(), 1)
  assert(r.detailOpen())
  for (const [x, y, state] of [
    [490, 190, 'paused'],
    [250, 190, 'cleaning'],
    [250, 260, 'idle'],
    [490, 260, 'returning'],
  ]) {
    tap(r, x, y)
    assert.equal(r.value(robot, 0), state)
  }
  for (const speed of ['turbo', 'max', 'off', 'custom', 'silent', 'balanced']) {
    tap(r, 400, 348)
    assert.equal(r.value(robot, 1), speed)
  }
  assert.equal(doc.selection.devices.find((d) => d.domain === 'vacuum').state, 'cleaning')
})

for (const kind of ['printer', 'router', 'vacuum']) {
  test(kind + ' · coincidencia de catálogo y simulador en 32 tamaños y en detalle', async () => {
    const doc = exampleDocument()
    const { tile } = cardExamples(doc).Dispositivos.find((e) => e.tile.type === kind)
    for (let i = 0; i < 32; i++) {
      const component = {
        ...tile,
        layout: { column: 0, row: 0, columns: (i % 8) + 1, rows: 1 + Math.floor(i / 8) },
      }
      const catalog = await setup(samplePage(doc, component))
      const simulator = await setup({
        ...doc,
        pages: [{ ...doc.pages[0], components: [component] }],
      })
      assert.deepEqual(draw(simulator), draw(catalog))
      assert.deepEqual(tap(simulator, 60, 48), draw(catalog, 0))
      assert(simulator.detailOpen())
    }
  })
}
test('Las estancias y los favoritos llegan al último equipo y vuelven al primero', async () => {
  for (const count of [1, 4, 5, 16, 32, 100]) {
    const devices = Array.from({ length: count }, (_, i) => ({
      domain: 'switch',
      id: 'switch.s' + i,
      name: 'Luz ' + i,
      area: 'Sala',
      areaId: 'room',
      controls: [],
      effects: [],
      state: 'off',
      favorite: true,
    }))
    const doc = migrateDocument({ version: 2, todo: 'todo.home', devices })
    const r = await setup(doc)
    for (const tab of [0, 1]) {
      r.navigate(tab)
      draw(r)
      const pages = tab ? Math.ceil(count / 4) : doc.pages.length
      for (let n = 1; n < pages; ++n) {
        swipe(r, 810, 260, 160)
        assert.equal(r.page(), n)
      }
      swipe(r, 810, 260, 160)
      assert.equal(r.page(), pages - 1)
      for (let n = pages - 2; n >= 0; --n) swipe(r, 100, 680, 160)
      assert.equal(r.page(), 0)
      for (let i = 0; i < count; i++) assert.equal(r.value(i, 0), 'off')
    }
  }
})

test('El X50 convierte bits y bytes y la HP cambia de fuente sin perder la lectura', async () => {
  const doc = navigationExample()
  const r = await setup(doc)
  const { subscriptions } = panelModel(doc.selection, doc)
  const item = (id) => subscriptions.find((s) => s.entity === id).item
  r.selectPage(1)
  const online = draw(r)
  assert.equal(r.status(item('sensor.x50_download')), '145 Mb/s')
  assert.equal(r.status(item('sensor.x50_upload')), '6.64 Mb/s')
  r.update(item('sensor.hp_black'), 0, 'unavailable')
  assert.deepEqual(draw(r), online)
  r.update(item('sensor.ipp_black'), 0, '0')
  assert(!Buffer.from(draw(r)).equals(online))
  r.update(item('sensor.x50_download'), 0, '0')
  assert.equal(r.status(item('sensor.x50_download')), '0 bit/s')
  r.update(item('binary_sensor.x50_wan'), 0, 'off')
  assert.equal(r.status(item('binary_sensor.x50_wan')), 'Sin red')
  const offline = draw(r)
  r.update(item('sensor.x50_download'), 0, '12345')
  assert.deepEqual(draw(r), offline)
})

test('Cancelar el puntero sobre un interruptor no ejecuta la acción', async () => {
  const doc = navigationExample()
  const r = await setup(doc)
  const outlet = panelModel(doc.selection, doc).subscriptions.find(
    (s) => s.entity === 'switch.enchufe',
  ).item
  draw(r)
  r.pointer(660, 395, true)
  r.cancelPointer()
  draw(r)
  assert.equal(r.value(outlet, 0), 'off')
  tap(r, 660, 395)
  assert.equal(r.value(outlet, 0), 'on')
})
