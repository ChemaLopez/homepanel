import { component, definitions, source, type Component, type Kind } from './components.ts'
import { discover } from './catalog.ts'
import { homeComponents } from './home.ts'
import { panelDocument, type PanelDocument } from './document.ts'
import { cardId, cards, versionTwo, type DeviceCard } from './domain/card.ts'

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

const extraStates = [
  {
    entity_id: 'light.rgb',
    state: 'on',
    area_id: 'cocina',
    attributes: {
      friendly_name: 'Luz RGB',
      supported_color_modes: ['rgb', 'color_temp'],
      brightness: 190,
      rgb_color: [255, 145, 54] as [number, number, number],
      color_temp_kelvin: 3200,
      effect_list: ['Fijo', 'Suave'],
      effect: 'Fijo',
    },
  },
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

/** Inventario ficticio para probar los mismos componentes que se publican desde Studio. */
export function exampleDocument() {
  const inventory = [
    ...states,
    ...extraStates,
    { entity_id: 'switch.toma_a', state: 'on', area_id: 'cocina' },
    { entity_id: 'switch.toma_b', state: 'off', area_id: 'cocina' },
    {
      entity_id: 'cover.garaje',
      state: 'closed',
      area_id: 'dormitorio',
      attributes: { friendly_name: 'Garaje', device_class: 'garage', supported_features: 11 },
    },
    {
      entity_id: 'binary_sensor.presencia',
      state: 'on',
      area_id: 'dormitorio',
      attributes: { friendly_name: 'Presencia', device_class: 'motion' },
    },
    {
      entity_id: 'valve.riego',
      state: 'closed',
      area_id: 'terraza',
      attributes: { friendly_name: 'Riego', supported_features: 3 },
    },
    {
      entity_id: 'sensor.potencia',
      state: '125',
      area_id: 'terraza',
      attributes: { friendly_name: 'Consumo', device_class: 'power', unit_of_measurement: 'W' },
    },
  ]
  const devices = discover(
    inventory,
    areas,
    [
      { id: 'ambiente', name: 'Ambiente' },
      { id: 'strip', name: 'Regleta' },
    ],
    inventory.map(({ entity_id, area_id }) => ({
      entity_id,
      area_id,
      device_id: ['sensor.ambiente', 'sensor.humedad_salon'].includes(entity_id)
        ? 'ambiente'
        : entity_id.startsWith('switch.toma')
          ? 'strip'
          : undefined,
    })),
    '°C',
  ).filter((d) => d.domain !== 'todo')
  devices.sort(
    (a, b) =>
      inventory.findIndex((s) => s.entity_id === a.id) -
      inventory.findIndex((s) => s.entity_id === b.id),
  )
  devices.push(...applianceExamples())
  const selection = versionTwo({ version: 2, todo: 'todo.example', devices })
  const climate = devices.find((d) => d.domain === 'climate')!
  const preference = selection.cards?.find((p) => p.id === cardId(climate))
  if (preference) preference.primary = climate.id
  return panelDocument.parse({
    id: 'homepanel',
    name: 'Casa',
    version: 3,
    hardware: 'waveshare-7b',
    homePage: 'home',
    homeStyle: 'minimal',
    pages: [{ id: 'home', name: 'Inicio', components: homeComponents(selection, true) }],
    selection,
  })
}

/** Una ficha reúne la pieza del lienzo y la tarjeta que se obtiene al agrupar sus entidades. */
export function cardExamples(doc: PanelDocument) {
  const layout = cards(doc.selection)
  function sample(type: Kind, entityId?: string, label: string = definitions[type][0]) {
    const card =
      type === 'temperature' || type === 'humidity'
        ? cards({ devices: doc.selection.devices.filter((d) => d.id === entityId) })[0]
        : layout.find((c) => c.device.entities.some((d) => d.id === entityId))
    const original = doc.pages[0]!.components.find(
      (c) => c.type === type && (!entityId || source(c)?.entityId === entityId),
    )
    const tile =
      original ??
      component.parse({
        id: type,
        type,
        version: 1,
        layout: { column: 0, row: 0, columns: 2, rows: 1 },
        properties: { title: label, target: type === 'navigation' ? doc.homePage : undefined },
        bindings: entityId ? { entity: { entityId } } : {},
      })
    if (!original && card?.preferences.alias) tile.properties.title = card.preferences.alias
    return { id: entityId ?? type, label, card, tile }
  }
  return {
    Dispositivos: [
      sample('printer', 'sensor.hp_status', 'Impresora HP'),
      sample('router', 'binary_sensor.x50_wan', 'Router X50'),
      sample('vacuum', 'vacuum.s7', 'Roborock S7'),
      sample('climate', 'climate.casa', 'Clima'),
      sample('light-card', 'light.salon'),
      sample('light-card', 'light.rgb', 'Luz RGB'),
      sample('switch', 'switch.enchufe', 'Enchufe'),
      sample('strip', 'switch.toma_a'),
      sample('cover', 'cover.persiana'),
      sample('cover', 'cover.garaje', 'Acceso'),
      sample('fan', 'fan.techo'),
      sample('valve', 'valve.riego'),
      sample('device', 'switch.toma_b'),
    ],
    Lecturas: [
      sample('device', 'sensor.humedad_salon', 'Ambiente'),
      sample('temperature', 'sensor.ambiente'),
      sample('humidity', 'sensor.humedad'),
      sample('binary_sensor', 'binary_sensor.ventana', 'Apertura'),
      sample('binary_sensor', 'binary_sensor.presencia', 'Presencia'),
      sample('sensor', 'sensor.potencia'),
    ],
    Interfaz: [
      sample('room'),
      sample('todo', 'todo.example'),
      sample('navigation'),
      sample('clock'),
      sample('text'),
      sample('icon'),
    ],
  }
}

export function samplePage(doc: PanelDocument, tile: Component): PanelDocument {
  const id = crypto.randomUUID()
  const page = { id, name: 'Ejemplo', components: [{ ...tile, id: crypto.randomUUID() }] }
  // La muestra de navegación conserva el destino sin arrastrar otros enlaces.
  const destination = doc.pages.find((p) => p.id === tile.properties.target)
  const pages =
    tile.type === 'navigation' && destination
      ? [
          page,
          {
            ...destination,
            components: destination.components.filter((c) => c.type !== 'navigation'),
          },
        ]
      : [page]
  return { ...doc, homePage: page.id, pages }
}

/** En Habitaciones el tamaño depende de cuántos equipos comparten la página. */
export function sampleRoom(doc: PanelDocument, first: DeviceCard, count: number): PanelDocument {
  // Un mismo dispositivo puede tener entidades en dos áreas. Evitar fusionarlas
  // al preparar las otras tarjetas de la estancia de muestra.
  const seen = new Set(first.device.entities.map((d) => d.deviceId).filter(Boolean))
  const group = [first]
  for (const other of cards(doc.selection)) {
    if (group.length >= count) break
    const id = other.device.entities[0]?.deviceId
    if (other.id === first.id || (id && seen.has(id))) continue
    if (id) seen.add(id)
    group.push(other)
  }
  const devices = group.flatMap((c) =>
    c.device.entities.map((d) => ({
      ...d,
      areaId: first.areaId,
      area: first.area,
    })),
  )
  const selection = {
    ...doc.selection,
    devices,
    cards: cards({ devices }).map((c, i) => ({ ...group[i]!.preferences, id: c.id })),
  }
  const pages = [
    {
      ...doc.pages.find((p) => p.id === doc.homePage)!,
      components: homeComponents(selection, true),
    },
  ]
  return { ...doc, pages, selection }
}

/** En cada tamaño se consulta la misma tarjeta física, incluso cuando hay varias luces por equipo. */
export function panelEntries(doc: PanelDocument) {
  const layout = cards(doc.selection)
  const tiles = doc.pages.flatMap((p) => p.components)
  const entries = tiles.map((tile) => {
    const entity = source(tile)?.entityId
    const card = layout.find((c) => c.device.entities.some((d) => d.id === entity))
    const readOnly =
      tile.type !== 'device' &&
      (entity?.startsWith('sensor.') || entity?.startsWith('binary_sensor.'))
    return {
      id: tile.id,
      card: readOnly && card?.controls.length ? undefined : card,
      tile,
      label: tile.properties.title || definitions[tile.type][0],
    }
  })
  const devices = layout.flatMap((card) => {
    const targets = card.controls.length ? card.controls : [card.primary.entity]
    return targets.map((d) => {
      const type: Kind =
        card.kind === 'printer' || card.kind === 'router'
          ? card.kind
          : d.domain === 'light'
            ? 'light-card'
            : card.kind === 'strip'
              ? 'strip'
              : d.domain === 'sensor' && (d.kind === 'temperature' || d.kind === 'humidity')
                ? d.kind
                : d.domain
      const tile =
        tiles.find((c) => c.type === type && source(c)?.entityId === d.id) ??
        component.parse({
          type,
          id: 'sample',
          version: 1,
          layout: { column: 0, row: 0, columns: 2, rows: 1 },
          properties: { title: card.name.slice(0, 96) },
          bindings: { entity: { entityId: d.id } },
        })
      const label = card.controls.length > 1 ? card.name + ' · ' + (d.alias || d.name) : card.name
      return { id: 'entity:' + d.id, card, tile, label }
    })
  })
  return {
    Dispositivos: devices.filter((e) => e.card.controls.length),
    Lecturas: devices.filter((e) => !e.card.controls.length),
    Páginas: entries,
  }
}

function applianceExamples() {
  const data = [
    ['hp', 'sensor.hp_status', 'Estado', 'printing'],
    ['hp', 'sensor.hp_black', 'Negro', '72', '%'],
    ['ipp', 'sensor.ipp_black', 'Negro', '72', '%'],
    ['ipp', 'sensor.ipp_color', 'Color', '46', '%'],
    ['hp', 'binary_sensor.hp_online', 'Conexión', 'on'],
    ['hp', 'binary_sensor.hp_paper', 'Papel atascado', 'off'],
    ['hp', 'binary_sensor.hp_supplies', 'Consumibles', 'off'],
    ['ipp', 'binary_sensor.ipp_error', 'Error', 'off'],
    ['hp', 'sensor.hp_pages', 'Páginas', '1248'],
    ['hp', 'sensor.hp_color_pages', 'Páginas en color', '355'],
    ['x50', 'binary_sensor.x50_wan', 'Internet', 'on'],
    ['x50', 'sensor.x50_download', 'Bajada', '145300000', 'bit/s'],
    ['x50', 'sensor.x50_upload', 'Subida', '830', 'kB/s'],
    ['x50', 'sensor.x50_received', 'Recibido', '25', 'GB'],
    ['x50', 'sensor.x50_sent', 'Enviado', '5', 'GB'],
    ['s7', 'vacuum.s7', 'Roborock S7', 'cleaning'],
    ['s7', 'sensor.s7_battery', 'Batería', '85', '%'],
    ['s7', 'sensor.s7_cleaning_area', 'Superficie', '42', 'm²'],
    ['s7', 'sensor.s7_cleaning_time', 'Duración', '38', 'min'],
    ['s7', 'binary_sensor.s7_charging', 'Cargando', 'off'],
    ['s7', 'sensor.s7_error', 'Error', 'none'],
    ['s7', 'sensor.s7_filter', 'Filtro', '93', 'h'],
    ['s7', 'sensor.s7_main_brush', 'Cepillo principal', '182', 'h'],
    ['s7', 'sensor.s7_side_brush', 'Cepillo lateral', '84', 'h'],
  ] as const
  return discover(
    data.map(([, entity_id, friendly_name, state, unit_of_measurement]) => ({
      entity_id,
      state,
      attributes: {
        friendly_name,
        unit_of_measurement,
        ...(entity_id === 'vacuum.s7'
          ? {
              supported_features: 8252,
              fan_speed_list: ['silent', 'balanced', 'turbo', 'max', 'off', 'custom'],
              fan_speed: 'balanced',
            }
          : {}),
      },
    })),
    areas,
    [
      { id: 'hp', name: 'Impresora HP', serial_number: 'EXAMPLE', area_id: 'salon' },
      { id: 'ipp', name: 'HP IPP', serial_number: 'EXAMPLE' },
      { id: 'x50', name: 'Router X50', area_id: 'salon' },
      { id: 's7', name: 'Roborock S7', area_id: 'salon' },
    ],
    data.map(([device_id, entity_id]) => ({ device_id, entity_id })),
  ).filter((d) => d.domain !== 'todo')
}

export function navigationExample() {
  const doc = exampleDocument()
  const samples = cardExamples(doc).Dispositivos
  function page(id: string, tiles: [string, number, number, number, number][]) {
    const components = tiles.map(([type, column, row, columns, rows], i) => ({
      ...samples.find((e) => e.tile.type === type)!.tile,
      id: id + i,
      layout: { column, row, columns, rows },
    }))
    return { id, name: id, components }
  }
  doc.pages.push(
    page('Red', [
      ['router', 0, 0, 4, 2],
      ['printer', 4, 0, 4, 2],
      ['vacuum', 0, 2, 6, 2],
      ['switch', 6, 2, 2, 2],
    ]),
    page('Limpieza', [['vacuum', 0, 0, 8, 4]]),
  )
  return doc
}
