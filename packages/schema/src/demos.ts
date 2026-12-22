import { discover } from './catalog.ts'
import { component, roomIcons, type Kind } from './components.ts'
import { panelDocument } from './document.ts'
import { cardId, versionTwo } from './domain/card.ts'

const areas = [
  { area_id: 'salon', name: 'Salón' },
  { area_id: 'cocina', name: 'Cocina' },
  { area_id: 'dormitorio', name: 'Dormitorio' },
  { area_id: 'terraza', name: 'Terraza' },
]
const states = [
  {
    entity_id: 'sensor.ambiente',
    state: '22.5',
    area_id: 'salon',
    attributes: {
      friendly_name: 'Temperatura',
      device_class: 'temperature',
      unit_of_measurement: '°C',
    },
  },
  {
    entity_id: 'sensor.humedad',
    state: '48',
    area_id: 'cocina',
    attributes: {
      friendly_name: 'Humedad',
      device_class: 'humidity',
      unit_of_measurement: '%',
    },
  },
  {
    entity_id: 'light.salon',
    state: 'on',
    area_id: 'salon',
    attributes: {
      friendly_name: 'Luz del salón',
      supported_color_modes: ['brightness'],
      brightness: 204,
    },
  },
  {
    entity_id: 'climate.casa',
    state: 'cool',
    area_id: 'salon',
    attributes: {
      friendly_name: 'Climatización',
      hvac_modes: ['off', 'cool', 'heat', 'auto'],
      temperature: 23,
      current_temperature: 22.5,
      min_temp: 16,
      max_temp: 30,
      target_temp_step: 0.5,
    },
  },
  {
    entity_id: 'cover.persiana',
    state: 'open',
    area_id: 'dormitorio',
    attributes: {
      friendly_name: 'Persiana',
      supported_features: 15,
      current_position: 50,
    },
  },
  {
    entity_id: 'fan.techo',
    state: 'off',
    area_id: 'terraza',
    attributes: {
      friendly_name: 'Ventilador',
      supported_features: 49,
      percentage: 0,
      percentage_step: 10,
    },
  },
]

const minimalStates = [
  {
    entity_id: 'sensor.humedad_salon',
    state: '48',
    area_id: 'salon',
    attributes: { friendly_name: 'Humedad', device_class: 'humidity', unit_of_measurement: '%' },
  },
  {
    entity_id: 'binary_sensor.ventana',
    state: 'off',
    area_id: 'salon',
    attributes: { friendly_name: 'Ventana del salón', device_class: 'window' },
  },
  {
    entity_id: 'switch.enchufe',
    state: 'off',
    area_id: 'cocina',
    attributes: { friendly_name: 'Enchufe', device_class: 'outlet' },
  },
]

export type Demo = 'minimal' | 'control'

/** Documentos reales con inventario ficticio. No consultan el inventario del usuario. */
export function demoDocument(variant: Demo) {
  const minimal = variant === 'minimal'
  const inventory = minimal ? [...states, ...minimalStates] : states
  const devices = discover(
    inventory,
    areas,
    minimal ? [{ id: 'ambiente', name: 'Ambiente' }] : [],
    inventory.map(({ entity_id, area_id }) => ({
      entity_id,
      area_id,
      device_id:
        minimal && ['sensor.ambiente', 'sensor.humedad_salon'].includes(entity_id)
          ? 'ambiente'
          : undefined,
    })),
    '°C',
  ).filter((d) => d.domain !== 'todo')
  function tile(
    type: Kind,
    title: string,
    entityId: string,
    color: string,
    column: number,
    row: number,
    columns: number,
    rows: number,
  ) {
    return component.parse({
      id: type,
      version: 1,
      type,
      layout: { column, row, columns, rows },
      properties: { variant, title, accentColor: color },
      bindings: {
        entity: {
          entityId,
          attribute: !minimal && type === 'climate' ? 'current_temperature' : undefined,
        },
      },
    })
  }
  const rooms = areas.map(({ area_id, name }, i) =>
    component.parse({
      id: area_id,
      version: 1,
      type: 'room',
      properties: { title: name, target: area_id, variant, roomIcon: roomIcons[i] },
      layout: { column: minimal ? i * 2 : 0, row: minimal ? 2 : i, columns: 2, rows: 1 },
    }),
  )
  const components = minimal
    ? [
        tile('temperature', 'Temperatura', 'sensor.ambiente', '#FFE0B2', 0, 0, 4, 2),
        tile('humidity', 'Humedad', 'sensor.humedad_salon', '#B5EFE3', 4, 0, 4, 2),
        ...rooms,
        tile('light-card', 'Luces', 'light.salon', '#FFD28A', 0, 3, 2, 1),
        tile('climate', 'Clima', 'climate.casa', '#95D3FF', 2, 3, 2, 1),
        tile('switch', 'Enchufe', 'switch.enchufe', '#85E7D7', 4, 3, 2, 1),
        tile('todo', 'Tareas', 'todo.demo', '#72E6CE', 6, 3, 2, 1),
      ]
    : [
        ...rooms,
        tile('light-card', 'Iluminación', 'light.salon', '#FFD28A', 2, 0, 3, 2),
        tile('climate', 'Climatización', 'climate.casa', '#95D3FF', 5, 0, 3, 2),
        tile('cover', 'Persiana', 'cover.persiana', '#C6B4FF', 2, 2, 3, 1),
        tile('humidity', 'Humedad', 'sensor.humedad', '#72E6CE', 5, 2, 3, 1),
        tile('fan', 'Ventilador', 'fan.techo', '#F1F6FF', 2, 3, 3, 1),
        tile('todo', 'Tareas', 'todo.demo', '#72E6CE', 5, 3, 3, 1),
      ]
  const selection = versionTwo({ version: 2, todo: 'todo.demo', devices })
  if (minimal) {
    const climate = devices.find((d) => d.domain === 'climate')!
    const preference = selection.cards?.find((p) => p.id === cardId(climate))
    if (preference) preference.primary = climate.id
  }
  return panelDocument.parse({
    id: variant,
    name: variant,
    version: 3,
    hardware: 'waveshare-7b',
    homePage: 'home',
    pages: [{ id: 'home', name: 'Inicio', components }],
    selection,
  })
}
