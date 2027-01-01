import test from 'node:test'
import assert from 'node:assert/strict'
import {
  discover,
  exampleDocument,
  fits,
  homeFrame,
  includeFavorites,
  navigationExample,
  panelDocument,
  panelModel,
  relocate,
  roomLayout,
  snapshot,
  source,
} from '@homepanel/schema'
import { cards } from '@homepanel/schema/domain/card.ts'
import { reconcile } from '@homepanel/schema/domain/panel.ts'
import { generate } from '../apps/api/src/server/generator/generate.ts'
import { readSettings } from '../apps/api/src/server/generator/settings.ts'
import { repository } from '../apps/api/src/server/database/repository.ts'

test('La serie de la impresora agrupa dos fuentes sin publicar el identificador ni duplicar tinta', () => {
  const { selection } = exampleDocument()
  const printers = cards(selection).filter((c) => c.kind === 'printer')
  assert.equal(printers.length, 1)
  const [hp] = printers
  assert.equal(hp.readings.filter((r) => r.entity.metric === 'black').length, 1)
  const ink = hp.readings.find((r) => r.entity.metric === 'black')
  assert.notEqual(ink.entity.id, ink.fallback.id)
  assert.equal(hp.sources.length, hp.readings.length + 1)
  assert(!JSON.stringify(selection).includes('EXAMPLE'))
  const { subscriptions } = panelModel(selection)
  assert.equal(subscriptions.filter((s) => s.entity.endsWith('_black')).length, 2)
  const devices = ['a', 'b'].map((id) => ({ id, name: 'HP DeskJet', serial_number: id }))
  const entries = devices.map(({ id }) => ({ device_id: id, entity_id: 'sensor.' + id }))
  const sensors = discover(
    entries.map((e) => ({ ...e, state: 'idle' })),
    [],
    devices,
    entries,
  )
  assert.equal(cards({ devices: sensors }).length, 2)
})

test('X50 omite la IP y el generador solo publica las operaciones anunciadas por el robot', () => {
  const sensors = ['binary_sensor.wan', 'sensor.external_ip', 'sensor.download']
  const catalog = discover(
    sensors.map((entity_id) => ({
      entity_id,
      state: '0',
      attributes: { unit_of_measurement: 'kB/s' },
    })),
    [],
    [{ id: 'test', model: 'Deco X50' }],
    sensors.map((entity_id) => ({ entity_id, device_id: 'test' })),
  )
  assert.deepEqual(catalog.map((d) => d.metric).sort(), ['down', 'wan'])
  const [v] = discover(
    [
      {
        entity_id: 'vacuum.example',
        state: 'paused',
        attributes: { supported_features: 8192 + 32 },
      },
    ],
    [],
    [],
    [],
  )
  const config = { version: 2, todo: 'todo.home', devices: [v] }
  const settings = readSettings('firmware/settings.example.yaml')
  const yaml = generate(config, settings)
  assert.match(yaml, /action: vacuum.start/)
  assert.doesNotMatch(yaml, /action: vacuum.(pause|stop|return_to_base|set_fan_speed)/)
  assert.throws(() => generate({ ...config, devices: [{ ...v, controls: ['stop'] }] }, settings))
  const doc = navigationExample()
  const robot = doc.selection.devices.find((d) => d.domain === 'vacuum')
  assert.equal(robot.speeds.length, 6)
  assert.equal(snapshot(doc).selection.devices.find((d) => d.id === robot.id).fan_speed, undefined)
  const full = generate(doc, settings)
  for (const key of robot.controls) assert(full.includes('action: vacuum.' + key))
  assert.match(full, /fan_speed: !lambda return payload/)
})

test('Los favoritos ocupan huecos disponibles y las personalizaciones sobreviven a revisión y reconciliación', () => {
  const db = repository(':memory:', 'panel')
  try {
    let doc = exampleDocument()
    assert.equal(homeFrame(doc, 'home').cell, 128)
    const home = structuredClone(doc.pages[0])
    for (const p of doc.selection.cards) p.favorite = true
    const pref = doc.selection.cards.find((p) => p.readings.includes('vacuum.s7'))
    pref.roomSize = { columns: 7, rows: 3 }
    pref.alias = 'Robot'
    doc = includeFavorites(doc)
    assert.deepEqual(doc.pages[0], home)
    assert.equal(includeFavorites(doc), doc)
    assert.equal(homeFrame(doc, 'home').cell, 124)
    const vacuum = doc.pages[1].components.find((c) => c.type === 'vacuum')
    const resized = { ...vacuum, layout: { column: 0, row: 0, columns: 8, rows: 4 } }
    const result = relocate(doc, resized)
    assert.equal(result.doc.pages.length, 3)
    assert.equal(homeFrame(result.doc, doc.pages[1].id).cell, 120)
    assert.deepEqual(result.doc.pages[2].components, [resized])
    const revision = db.save(result.doc, 'homepanel')
    const restored = db.read('homepanel', revision.revision).document
    assert.deepEqual(restored.pages, result.doc.pages)
    assert.equal(source(restored.pages[2].components[0]).entityId, 'vacuum.s7')
    const config = reconcile(restored.selection, doc.selection.devices)
    const saved = cards(config).find((c) => c.kind === 'vacuum')
    assert.deepEqual(saved.preferences.roomSize, pref.roomSize)
    assert.equal(saved.name, 'Robot')
    assert(saved.favorite)
    pref.roomSize.rows = 5
    assert.throws(() => panelDocument.parse(doc))
  } finally {
    db.close()
  }
})

test('La distribución por habitación mantiene las dimensiones y nunca solapa tarjetas', () => {
  for (const n of [1, 4, 5, 16, 32, 100]) {
    const sizes = Array.from({ length: n }, (_, i) => ({
      columns: (i % 8) + 1,
      rows: (Math.floor(i / 8) % 4) + 1,
    }))
    const list = roomLayout(sizes)
    assert.equal(list.length, n)
    for (const [i, { page, layout, bounds }] of list.entries()) {
      assert.equal(layout.columns, sizes[i].columns)
      assert.equal(layout.rows, sizes[i].rows)
      assert(
        fits(
          layout,
          list
            .slice(0, i)
            .filter((p) => p.page === page)
            .map((p) => p.layout),
        ),
      )
      assert(bounds.left >= 4 && bounds.left + bounds.width <= 1020)
      assert(bounds.top >= 84 && bounds.top + bounds.height <= 452)
    }
  }
})

test('El X50 exige al menos 2 × 2 al generar el firmware', () => {
  const doc = navigationExample()
  const settings = readSettings('firmware/settings.example.yaml')
  const source = doc.selection.cards.find((card) => card.readings.includes('binary_sensor.x50_wan'))
  source.favorite = true
  const withFavorite = includeFavorites({ ...doc, pages: [doc.pages[0]] })
  const favorite = withFavorite.pages.flatMap((page) => page.components).find((card) => card.type === 'router')
  assert.equal(favorite.layout.columns, 2)
  assert.equal(favorite.layout.rows, 2)
  const router = doc.pages.flatMap((page) => page.components).find((card) => card.type === 'router')
  for (const [columns, rows] of [[1, 2], [2, 1]]) {
    Object.assign(router.layout, { columns, rows })
    assert.throws(() => generate(doc, settings), /router necesita al menos 2 × 2/)
  }
  Object.assign(router.layout, { columns: 2, rows: 2 })
  assert.doesNotThrow(() => generate(doc, settings))
})
