import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rooms, liftRoom, moveDevice } from '../domain/room.ts'
import { reconcile } from '../domain/panel.ts'
import { displayed, selectDevices } from '../domain/device.ts'
import { adjustable, target } from '../domain/climate.ts'
import { marker, wheelColor } from '../web/devices/color.ts'
import { discover } from '../backend/home-assistant/catalog.ts'
import { migrate } from '../backend/configuration/settings.ts'
import { generate } from '../backend/firmware/generate.ts'
import { inventory } from '../backend/home-assistant/client.ts'
import { parse } from 'yaml'
import { readFileSync } from 'node:fs'

const settings = parse(
  readFileSync(new URL('../../firmware/settings.example.yaml', import.meta.url), 'utf8'),
)
const config = migrate(settings)
const areas = [
  { area_id: 'a', name: 'Salón' },
  { area_id: 'b', name: 'Oficina' },
]
const devices = [{ id: 'dev', area_id: 'a' }]
const entries = [
  { id: 'one', entity_id: 'light.uno', device_id: 'dev' },
  { entity_id: 'light.dos', device_id: 'dev', area_id: 'b' },
  { entity_id: 'light.hidden', hidden_by: 'user' },
  { entity_id: 'sensor.disabled', disabled_by: 'user' },
]
const states = entries.map(({ entity_id }) => ({ entity_id, state: 'on' }))
const catalog = discover(states, areas, devices, entries)

test('prioriza la estancia de la entidad y excluye ocultas y deshabilitadas', () => {
  assert.deepEqual(
    catalog.map((d) => [d.id, d.area]),
    [
      ['light.dos', 'Oficina'],
      ['light.uno', 'Salón'],
    ],
  )
  assert.equal(rooms(catalog).length, 2)
  assert.equal(discover(states, [], [], [])[0].area, 'Sin estancia')
})
test('conserva preferencias y la única lista al migrar y redescubrir', () => {
  assert.equal(config.todo, settings.todo_entity)
  assert.equal(config.devices.length, 5)
  const old = {
    ...config,
    devices: [{ ...catalog[1], alias: 'Techo', favorite: true }, config.devices[0]],
  }
  const current = reconcile(old, [{ ...catalog[1], id: 'light.nueva', area: 'Cocina' }])
  assert.equal(current.devices[0].id, 'light.nueva')
  assert.equal(current.devices[0].alias, 'Techo')
  assert.equal(current.devices[0].favorite, true)
  assert.equal(current.devices[0].area, 'Cocina')
  assert.equal(current.devices[1].missing, true)
})
test('capacidades de luz y representación de sensores', () => {
  const [light] = discover(
    [
      {
        entity_id: 'light.rgb',
        attributes: { supported_color_modes: ['rgbww', 'color_temp'], effect_list: ['A'] },
      },
    ],
    [],
    [],
    [],
  )
  assert.deepEqual(light.controls, ['brightness', 'rgb_color', 'color_temp_kelvin', 'effect'])
  assert.deepEqual(catalog[0].controls, [])
  assert.equal(displayed({ domain: 'sensor', state: '21', unit: '°C' }), '21 °C')
  assert.equal(displayed({ domain: 'binary_sensor', kind: 'door', state: 'on' }), 'Abierta')
  assert.equal(displayed({ domain: 'light', state: 'unknown' }), 'No disponible')
  const yaml = generate({ ...config, devices: [light] }, settings)
  assert.match(yaml, /colour \| from_json/)
  assert.match(yaml, /light.turn_on/)
})
test('el marcador reproduce el color de la rueda y limita los toques exteriores', () => {
  assert.deepEqual(wheelColor(0, 0), [255, 255, 255])
  assert.deepEqual(wheelColor(0, -2), [255, 0, 0])
  for (const rgb of [
    [255, 0, 0],
    [0, 255, 0],
    [0, 0, 255],
    [128, 255, 46],
    [255, 255, 255],
  ]) {
    const { x, y } = marker(rgb)
    assert.deepEqual(wheelColor(x, y), rgb)
  }
})

test('climatización con una consigna, límites y acciones independientes de las luces', () => {
  const [ac] = discover(
    [
      {
        entity_id: 'climate.test',
        state: 'cool',
        attributes: {
          hvac_modes: ['off', 'cool', 'fan_only'],
          current_temperature: 24,
          temperature: 22,
          min_temp: 18,
          max_temp: 29,
          target_temp_step: 0.5,
          fan_modes: ['auto', 'high'],
        },
      },
    ],
    [],
    [],
    [],
    '°C',
  )
  assert.deepEqual(ac.controls, ['temperature', 'hvac_mode', 'fan_mode'])
  assert.equal(displayed(ac), 'Frío · 24°C')
  assert.equal(adjustable(ac), true)
  for (const state of ['off', 'dry', 'fan_only']) assert.equal(adjustable({ ...ac, state }), false)
  assert.equal(target(ac, 1), 22.5)
  assert.equal(target({ ...ac, temperature: 18 }, -1), 18)
  assert.equal(target({ ...ac, temperature: 29 }, 1), 29)
  const yaml = generate({ ...config, devices: [...config.devices, ac] }, settings)
  assert.match(yaml, /hp::add_climate\(\{18,29,0\.5,/)
  for (const control of ac.controls) assert.ok(yaml.includes('action: climate.set_' + control))
  const subscriptions = yaml.split('\n').filter((line) => line.includes('"entity_id":"climate.test"'))
  assert.equal(subscriptions.length, 5)
  for (const [slot, field] of [
    'temperature',
    'current_temperature',
    'fan_mode',
    'hvac_action',
  ].entries()) {
    assert.ok(subscriptions[slot + 1].includes('"attribute":"' + field + '"'))
    assert.ok(subscriptions[slot + 1].includes('values[' + (slot + 1) + ']'))
  }
  assert.throws(() => generate({ ...config, devices: [ac, ac] }, settings))
  assert.throws(() => generate({ ...config, devices: [{ ...ac, step: 0 }] }, settings))
})

test('los equipos con doble consigna conservan los modos sin enviar una temperatura única', () => {
  const [ac] = discover(
    [
      {
        entity_id: 'climate.range',
        state: 'heat_cool',
        attributes: {
          hvac_modes: ['off', 'heat_cool'],
          supported_features: 2,
          min_temp: 10,
          max_temp: 30,
          target_temp_low: 18,
          target_temp_high: 25,
        },
      },
    ],
    [],
    [],
    [],
  )
  assert.deepEqual(ac.controls, ['hvac_mode'])
  assert.equal(adjustable(ac), false)
  assert.doesNotMatch(
    generate({ ...config, devices: [ac] }, settings),
    /climate.set_temperature|climate.set_fan_mode/,
  )
})
test('sin truncado, sin inyección de metadatos y sin duplicados', () => {
  for (const n of [10, 25, 50, 100]) {
    const devices = Array.from({ length: n }, (_, i) => ({
      ...catalog[0],
      id: 'light.test_' + i,
      alias: '"\n${test}',
    }))
    const yaml = generate({ ...config, devices }, settings)
    assert.equal(yaml.match(/"platform":"homeassistant"/g).length, n)
    assert.ok(!yaml.includes('${test}'))
  }
  assert.throws(() => generate({ ...config, devices: [catalog[0], catalog[0]] }, settings))
  assert.throws(() => generate({ ...config, todo: 'sensor.x' }, settings))
})
test('REST y WebSocket con registros simulados', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url.pathname, '/ha/api/states')
    assert.equal(opts.headers.Authorization, 'Bearer demo')
    return Response.json(states)
  })
  class FakeSocket {
    constructor(url) {
      assert.equal(url.href, 'wss://example.test/ha/api/websocket')
      this.emit({ type: 'auth_required' })
    }
    emit(data) {
      queueMicrotask(() => this.onmessage({ data: JSON.stringify(data) }))
    }
    send(raw) {
      const { id, type, access_token } = JSON.parse(raw)
      if (type === 'auth') {
        assert.equal(access_token, 'demo')
        return this.emit({ type: 'auth_ok' })
      }
      const result = {
        'config/area_registry/list': areas,
        'config/device_registry/list': devices,
        'config/entity_registry/list': entries,
      }[type]
      this.emit({ id, type: 'result', success: true, result })
    }
    close() {}
  }
  const original = globalThis.WebSocket
  t.after(() => {
    globalThis.WebSocket = original
  })
  globalThis.WebSocket = FakeSocket
  assert.deepEqual(await inventory({ url: 'https://example.test/ha', token: 'demo' }), catalog)
})

test('selección parcial y por habitación sin duplicados', () => {
  const selected = selectDevices([catalog[0]], catalog, true)
  assert.deepEqual(selected, catalog)
  assert.deepEqual(selectDevices(selected, [catalog[0]], false), [catalog[1]])
  assert.deepEqual(selectDevices(selected, catalog, false), [])
})

test('el orden del panel y el de las suscripciones coinciden', () => {
  const third = { ...catalog[1], id: 'light.tres', key: 'three' }
  const before = [catalog[0], catalog[1], third]
  assert.equal(moveDevice(before, 'light.dos', 'light.uno'), before)
  const moved = moveDevice(before, 'light.uno', 'light.tres')
  const after = liftRoom(moved, catalog[1].areaId)
  assert.deepEqual(after, [third, catalog[1], catalog[0]])
  assert.deepEqual(before, [catalog[0], catalog[1], third])
  const yaml = generate({ ...config, devices: after }, settings)
  const entities = [...yaml.matchAll(/"entity_id":"([^"]+)"/g)].map((match) => match[1])
  assert.deepEqual(
    entities,
    rooms(after).flatMap((room) => room.devices.map((d) => d.id)),
  )
})

test('conserva los controles de luces sin conexión y sigue el cambio de ID de la lista', () => {
  const saved = {
    ...config,
    todoKey: 'todo1',
    devices: [{ ...catalog[1], controls: ['brightness'], effects: [] }],
  }
  const next = reconcile(saved, [
    { ...catalog[1], state: 'unavailable' },
    { domain: 'todo', key: 'todo1', id: 'todo.new' },
  ])
  assert.equal(next.todo, 'todo.new')
  assert.deepEqual(next.devices[0].controls, ['brightness'])
  assert.equal(displayed(next.devices[0]), 'No disponible')
})
