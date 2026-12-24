import test from 'node:test'
import assert from 'node:assert/strict'
import {
  cardExamples,
  sampleRoom,
  samplePage,
  roomAppearance,
  pixels,
  definitions,
  exampleDocument,
  homeComponents,
  migrateDocument,
  panelDocument,
  snapshot,
  source,
  colors,
  appearance,
  upgradeHome,
} from '@homepanel/schema'
import { cards, cardLabels, physicalDevices, hasDetail } from '@homepanel/schema/domain/card.ts'
import { reconcile } from '@homepanel/schema/domain/panel.ts'
import { session } from '../apps/api/src/modules/home-assistant/session.ts'
import { readSettings } from '../apps/api/src/modules/generator/settings.ts'
import { repository } from '../apps/api/src/database/repository.ts'
import { queue } from '../apps/api/src/modules/publishing/queue.ts'

test('El catálogo cubre todas las tarjetas y todos los componentes', () => {
  const doc = exampleDocument()
  const entries = Object.values(cardExamples(doc)).flat()
  assert.equal(new Set(entries.map((c) => c.id)).size, entries.length)
  assert.deepEqual(new Set(entries.map((c) => c.tile.type)), new Set(Object.keys(definitions)))
  assert.deepEqual(
    new Set(entries.flatMap((c) => (c.card ? [c.card.kind] : []))),
    new Set(Object.keys(cardLabels)),
  )
  for (const { tile, card } of entries) {
    for (let rows = 1; rows <= 4; rows++)
      for (let columns = 1; columns <= 8; columns++) {
        const layout = { column: 0, row: 0, columns, rows }
        const sample = panelDocument.parse(samplePage(doc, { ...tile, layout }))
        assert.deepEqual(appearance(sample.pages[0].components[0]).bounds, pixels(layout))
      }
    if (!card) continue
    for (const [count, width, height] of [
      [4, 504, 180],
      [2, 504, 368],
      [1, 1016, 368],
    ]) {
      const room = panelDocument.parse(sampleRoom(doc, card, count))
      const list = cards(room.selection)
      assert.equal(list.length, count)
      assert.equal(list[0].kind, card.kind)
      assert.equal(list[0].id, card.id)
      assert.deepEqual(roomAppearance(card, 0, count).bounds, { left: 4, top: 84, width, height })
    }
    assert.equal(
      hasDetail(card),
      [
        'climate',
        'light',
        'strip',
        'cover',
        'access',
        'valve',
        'fan',
        'printer',
        'router',
        'vacuum',
      ].includes(card.kind),
    )
  }
})

test('Inicio respeta la selección, los huecos y las personalizaciones de documentos anteriores', () => {
  const doc = exampleDocument()
  const items = doc.pages[0].components
  assert.equal(items.length, 10)
  assert.deepEqual(
    items.filter((c) => c.type === 'room').map((c) => c.properties.target),
    ['salon', 'cocina', 'dormitorio', 'terraza'],
  )
  assert.deepEqual(homeComponents({ ...doc.selection, devices: [] }, false), [])
  const light = doc.selection.devices.find((d) => d.domain === 'light')
  const partial = homeComponents({ ...doc.selection, devices: [light] }, false)
  assert.deepEqual(
    partial.map((c) => c.type),
    ['room', 'light-card'],
  )
  assert.equal(source(partial[1]).entityId, light.id)
  assert.equal(partial[1].layout.row, 3)
  for (const variant of ['classic', 'control', undefined]) {
    const item = items.find((c) => c.type === 'light-card')
    item.properties.variant = variant
    item.properties.accentColor = '#234567'
    const next = panelDocument.parse(doc).pages[0].components.find((c) => c.id === item.id)
    assert.equal(next.properties.variant, 'minimal')
    assert.deepEqual(next.layout, item.layout)
    assert.deepEqual(next.bindings, item.bindings)
    assert.equal(appearance(next).face.valueColor, '#234567')
    assert.equal(appearance(next).background, colors.tile)
  }
})

test('Migrar selecciones v1 y v2 mantiene favoritos, alias, lecturas y orden', () => {
  const { selection } = exampleDocument()
  const devices = structuredClone(
    selection.devices.filter((d) => d.domain === 'light' || d.domain === 'fan'),
  )
  devices[0].alias = 'Lámpara'
  devices[0].favorite = true
  const v1 = migrateDocument({ version: 1, todo: selection.todo, devices })
  assert.equal(v1.pages[0].components[0].properties.title, 'Lámpara')
  selection.cards[0].alias = 'Salón'
  selection.cards[0].favorite = true
  selection.cards[0].readings.reverse()
  const v2 = snapshot(migrateDocument(selection))
  assert.deepEqual(v2.selection.cards, selection.cards)
  assert.equal(v2.pages[0].components[0].properties.title, 'Salón')
  assert.ok(v2.selection.devices.every((d) => !('state' in d)))
})

test('Descubrimiento inicial, cambios en directo y redescubrimiento con registro actualizado', async (t) => {
  // Se reproducen las respuestas del WebSocket sin abrir una conexión.
  let socket
  const original = globalThis.WebSocket
  globalThis.WebSocket = class {
    constructor() {
      socket = this
    }
    close() {}
    send() {}
    emit(data) {
      this.onmessage({ data: JSON.stringify(data) })
    }
  }
  const ha = session()
  t.after(() => {
    ha.close()
    globalThis.WebSocket = original
  })
  const ids = [
    'light.luz',
    'sensor.grados',
    'binary_sensor.puerta',
    'switch.toma',
    'climate.casa',
    'todo.casa',
    'cover.ventana',
    'fan.techo',
    'valve.patio',
    'sensor.oculto',
    'switch.deshabilitado',
    'weather.casa',
  ]
  const states = ids.map((entity_id) => ({ entity_id, state: 'unavailable' }))
  states[1] = {
    entity_id: ids[1],
    state: '0',
    attributes: { temperature: 'atributo ajeno', device_class: 'temperature' },
  }
  const entries = ids.map((entity_id, i) => ({
    entity_id,
    id: 'key' + i,
    device_id: i < 2 ? 'shared' : undefined,
    hidden_by: i === 9 ? 'user' : undefined,
    disabled_by: i === 10 ? 'user' : undefined,
  }))
  async function connect() {
    const result = ha.connect({ url: 'http://example.invalid', token: 'example' })
    socket.emit({ type: 'auth_ok' })
    const responses = [[], [{ id: 'shared' }], entries, {}, states, null, null, null, null]
    responses.forEach((result, i) =>
      socket.emit({ type: 'result', success: true, id: i + 1, result }),
    )
    return result
  }
  const first = await connect()
  assert.deepEqual(new Set(first.catalog.map((d) => d.id)), new Set(ids.slice(0, 9)))
  assert.deepEqual(first.summary, { hidden: 1, disabled: 1, unsupported: 1, diagnostic: 0 })
  const devices = first.catalog.filter((d) => d.domain !== 'todo')
  assert.equal(physicalDevices(devices).length, 7)
  assert.equal(devices.find((d) => d.id === ids[1]).state, '0')
  function change(entity_id, new_state) {
    socket.emit({ event: { event_type: 'state_changed', data: { entity_id, new_state } } })
  }
  change('sensor.nuevo', {
    entity_id: 'sensor.nuevo',
    state: '45',
    attributes: { unit_of_measurement: 'dBm' },
  })
  assert.equal(ha.read().summary.diagnostic, 1)
  assert.equal(ha.read().catalog.length, 10)
  change('sensor.nuevo', null)
  assert.equal(ha.read().summary.diagnostic, 0)
  socket.emit({ event: { event_type: 'device_registry_updated' } })
  assert.equal(ha.read(), undefined)
  states[0].entity_id = entries[0].entity_id = 'light.renombrada'
  const second = await connect()
  const updated = reconcile({ version: 2, todo: ids[5], devices }, second.catalog, second.excluded)
  assert.equal(updated.devices.length, devices.length)
  assert.ok(updated.devices.some((d) => d.id === 'light.renombrada' && !d.missing))
})

test('La cola valida y publica la revisión elegida con Minimal y un worker simulado', async (t) => {
  const settings = readSettings('firmware/settings.example.yaml')
  const db = repository(':memory:', settings.device_name)
  t.after(() => db.close())
  const jobs = []
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    jobs.push(JSON.parse(options.body))
    return new Response(JSON.stringify({ kind: 'complete', message: 'Simulado' }) + '\n')
  })
  const enqueue = queue(db, settings, 'http://example.invalid', 'example')
  const selected = db.save(exampleDocument(), 'homepanel')
  db.save(migrateDocument({ version: 2, todo: 'todo.home', devices: [] }), 'homepanel')
  for (const action of ['validate', 'publish']) {
    const { id } = enqueue(selected.revision, action)
    for (let i = 0; i < 50 && db.job(id).status !== 'complete'; i++)
      await new Promise((resolve) => setTimeout(resolve, 5))
    assert.equal(db.job(id).status, 'complete')
    assert.equal(db.job(id).revision, selected.revision)
  }
  const history = db.revisions('homepanel')
  assert.equal(history[0].published, false)
  assert.equal(history[1].published, true)
  const failed = db.enqueue(history[0].revision, 'publish')
  db.record(failed, { kind: 'failed', message: 'Interrumpido' })
  assert.equal(db.revisions('homepanel')[1].published, true)
  assert.equal(jobs[0].yaml, jobs[1].yaml)
  assert.match(jobs[0].yaml, /ui\/design-system\/minimal\.h/)
  assert.match(jobs[0].yaml, /ambient_panels.push_back/)
  assert.match(jobs[0].yaml, /hp::render_due/)
})

test('El arranque reconstruye Inicio una vez y conserva la revisión antigua en Historial', () => {
  const db = repository(':memory:', 'panel')
  try {
    const old = exampleDocument()
    delete old.homeStyle
    const light = old.pages[0].components.find((c) => c.type === 'light-card')
    light.properties.accentColor = '#123456'
    light.layout.row = 0
    old.pages[0].components = [light]
    old.pages.push({ id: 'extra', name: 'Otra página', components: [] })
    const first = db.save(old, 'homepanel')
    const next = upgradeHome(first.document)
    assert.equal(next.pages[0].components.length, 10)
    const updated = next.pages[0].components.find((c) => c.id === light.id)
    assert.deepEqual(updated.bindings, light.bindings)
    assert.equal(updated.properties.accentColor, '#123456')
    assert.equal(updated.layout.row, 3)
    assert.deepEqual(next.pages[1], old.pages[1])
    next.pages[0].components.pop()
    db.save(next, 'homepanel')
    assert.equal(upgradeHome(db.read('homepanel').document).pages[0].components.length, 9)
    assert.deepEqual(db.read('homepanel', first.revision).document.pages[0].components, [light])
  } finally {
    db.close()
  }
})
