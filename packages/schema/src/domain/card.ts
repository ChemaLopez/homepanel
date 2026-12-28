import { available, displayed, title, type DeviceEntity } from './device.ts'
import { climateLabel } from './climate.ts'
import type { PanelConfig } from './panel.ts'

export interface PhysicalDevice {
  id: string
  name: string
  areaId: string
  area: string
  entities: DeviceEntity[]
}
export interface CardPreferences {
  id: string
  alias?: string | undefined
  favorite?: boolean
  primary?: string | undefined
  roomSize?: { columns: number; rows: number } | undefined
  readings: string[]
}
export interface Reading {
  id: string
  name: string
  entity: DeviceEntity
  fallback?: DeviceEntity
  batteryAlert?: DeviceEntity
  attribute?: 'current_temperature' | 'current_humidity'
  kind: string
  unit: string
}

export const cardLabels = {
  printer: 'Impresora',
  router: 'Router',
  vacuum: 'Robot aspirador',
  climate: 'Clima',
  light: 'Luz',
  strip: 'Regleta',
  switch: 'Enchufe',
  cover: 'Persiana',
  access: 'Acceso',
  valve: 'Válvula',
  fan: 'Ventilador',
  contact: 'Apertura',
  motion: 'Presencia',
  environment: 'Ambiente',
  sensor: 'Sensor',
}
export type CardKind = keyof typeof cardLabels
export const cardIcons: Record<CardKind, string> = {
  printer: '≡',
  router: '↔',
  vacuum: '◉',
  climate: '≈',
  light: '☼',
  strip: '≡',
  switch: '◘',
  cover: '↕',
  access: '⌂',
  valve: '♦',
  fan: '◐',
  contact: '□',
  motion: '↔',
  environment: '◊',
  sensor: '●',
}
export interface DeviceCard extends Omit<PhysicalDevice, 'entities'> {
  device: PhysicalDevice
  kind: CardKind
  favorite: boolean
  preferences: CardPreferences
  sources: Reading[]
  readings: Reading[]
  primary: Reading
  controls: DeviceEntity[]
}

export function cardId(d: DeviceEntity) {
  return d.deviceId ? JSON.stringify([d.deviceId, d.areaId]) : 'entity:' + (d.key || d.id)
}

export function physicalDevices(entities: DeviceEntity[]) {
  const groups = new Map<string, PhysicalDevice>()
  for (const d of entities) {
    const id = cardId(d)
    const group = groups.get(id) ?? {
      id,
      areaId: d.areaId,
      area: d.area,
      name: d.deviceName || d.name,
      entities: [],
    }
    group.entities.push(d)
    groups.set(id, group)
  }
  return [...groups.values()]
}

function measurement(d: DeviceEntity) {
  if (d.kind) return d.kind
  if (d.domain !== 'sensor') return ''
  if (['°C', '°F', 'K'].includes(d.unit || '')) return 'temperature'
  if (d.unit === '%' && /humidity|humedad/i.test(d.id + d.name)) return 'humidity'
  if (d.unit === '%' && /battery|batería/i.test(d.id + d.name)) return 'battery'
  if (['hPa', 'mbar'].includes(d.unit || '')) return 'pressure'
  if (d.unit === 'ppm') return 'carbon_dioxide'
  return ''
}

const spanish = new Intl.Collator('es', { sensitivity: 'base' })
const measurementNames: Record<string, string> = {
  temperature: 'Temperatura',
  humidity: 'Humedad',
  battery: 'Batería',
  pressure: 'Presión',
  power: 'Potencia',
  energy: 'Consumo',
  illuminance: 'Iluminancia',
  carbon_dioxide: 'CO2',
}

// Solo se abrevia dentro de la tarjeta. El editor independiente y las
// confirmaciones necesitan el nombre completo para identificar el destino.
function readingName(entity: DeviceEntity, heading: string) {
  if (entity.alias) return entity.alias
  const name = entity.name.trim().replace(/\s+/gu, ' ')
  const prefixes = [entity.deviceName, heading]
    .filter((s): s is string => !!s?.trim())
    .map((s) => s.trim().replace(/\s+/gu, ' '))
    .sort((a, b) => b.length - a.length)
  for (const prefix of prefixes) {
    if (spanish.compare(name, prefix) === 0)
      return (
        measurementNames[measurement(entity)] ?? (entity.domain === 'sensor' ? 'Valor' : 'Estado')
      )
    // Exigir un separador evita recortar «Salón» en «Salón2».
    for (const match of name.matchAll(/[\s:·|–—_-]+/gu)) {
      if (spanish.compare(name.slice(0, match.index), prefix) !== 0) continue
      const rest = name.slice(match.index + match[0].length)
      if (rest) return rest.charAt(0).toLocaleUpperCase('es') + rest.slice(1)
    }
  }
  return entity.name
}

export function readingsFor(device: PhysicalDevice, heading = device.name) {
  const readings: Reading[] = []
  const sensors = new Set(device.entities.filter((d) => d.domain === 'sensor').map(measurement))
  for (const entity of device.entities) {
    const name = readingName(entity, heading)
    const batteryAlert = entity.domain === 'binary_sensor' && entity.kind === 'battery'
    readings.push({
      id: entity.id,
      name:
        batteryAlert && !entity.alias && /^(bater[ií]a|battery)$/iu.test(name)
          ? 'Batería baja'
          : name,
      entity,
      unit: entity.unit || '',
      kind: measurement(entity),
    })
    if (entity.domain !== 'climate') continue
    for (const attribute of entity.readings ?? ['current_temperature']) {
      const temp = attribute === 'current_temperature'
      const kind = temp ? 'temperature' : 'humidity'
      if (!sensors.has(kind))
        readings.push({
          id: entity.id + ':' + attribute,
          entity,
          attribute,
          kind,
          name: temp ? 'Temperatura' : 'Humedad',
          unit: temp ? entity.unit || '°' : '%',
        })
    }
  }
  // Evitar que dos salidas distintas terminen con el mismo rótulo.
  const ambiguous = readings.filter((r) =>
    readings.some((other) => r !== other && spanish.compare(r.name, other.name) === 0),
  )
  for (const r of ambiguous) {
    if (!r.attribute) r.name = title(r.entity)
  }
  return readings
}

const environmental = [
  'temperature',
  'humidity',
  'pressure',
  'atmospheric_pressure',
  'carbon_dioxide',
  'illuminance',
]
const contacts = ['door', 'garage_door', 'window', 'opening']
const movement = ['motion', 'occupancy', 'presence']
const controls = ['vacuum', 'climate', 'light', 'cover', 'valve', 'fan', 'switch']

function classify(control: DeviceEntity | undefined, count: number, readings: Reading[]): CardKind {
  switch (control?.domain) {
    case 'switch':
      return count > 1 ? 'strip' : 'switch'
    case 'cover':
      return ['door', 'garage', 'gate'].includes(control.kind || '') ? 'access' : 'cover'
    case 'valve':
    case 'fan':
    case 'light':
    case 'climate':
      return control.domain
  }
  if (readings.some((r) => contacts.includes(r.kind))) return 'contact'
  if (readings.some((r) => movement.includes(r.kind))) return 'motion'
  return readings.some((r) => environmental.includes(r.kind)) ? 'environment' : 'sensor'
}

// Solo se asocia una pareja inequívoca. Las dos fuentes siguen seleccionadas
// para que el aviso funcione incluso si deja de llegar el porcentaje.
function combineBattery(sources: Reading[]): Reading[] {
  const battery = sources.filter((r) => r.kind === 'battery')
  const level = battery.find((r) => r.entity.domain === 'sensor' && r.unit === '%')
  const alert = battery.find((r) => r.entity.domain === 'binary_sensor')
  if (battery.length !== 2 || !level || !alert) return sources
  return sources
    .filter((r) => r !== alert)
    .map((r) => (r === level ? { ...level, batteryAlert: alert.entity } : r))
}

export function makeCard(device: PhysicalDevice, saved?: CardPreferences): DeviceCard {
  const { entities, id, areaId, area } = device
  const targets = controls.flatMap((domain) => entities.filter((d) => d.domain === domain))
  const main = targets[0]
  const all = readingsFor(device, saved?.alias || device.name)
  const order = saved?.readings || []
  const sources = [
    ...order.flatMap((key) => all.filter((r) => r.id === key)),
    ...all.filter((r) => !order.includes(r.id) && (!r.attribute || !order.includes(r.entity.id))),
  ]
  const profile =
    main?.domain === 'vacuum'
      ? 'vacuum'
      : entities.find((d) => d.profile && d.profile !== 'vacuum')?.profile
  const readings: Reading[] = []
  for (const r of combineBattery(sources)) {
    const role = r.entity.metric
    const duplicate =
      profile === 'printer' && role && readings.find((x) => x.entity.metric === role)
    if (duplicate && !duplicate.fallback) duplicate.fallback = r.entity
    else readings.push({ ...r })
  }
  const kind =
    profile ?? classify(main, targets.filter((d) => d.domain === 'switch').length, readings)
  const preferred = sources.find((r) => r.id === saved?.primary)
  const highlighted =
    preferred &&
    readings.find(
      (r) =>
        r.id === preferred.id ||
        r.batteryAlert === preferred.entity ||
        r.fallback === preferred.entity,
    )
  const priority = kind === 'contact' ? contacts : kind === 'motion' ? movement : environmental
  const ambient = readings.find((r) => r.kind === 'temperature')
  const primary =
    highlighted ??
    (profile &&
      readings.find(
        (r) =>
          r.entity.metric ===
          (profile === 'printer' ? 'printing' : profile === 'router' ? 'wan' : 'activity'),
      )) ??
    (kind === 'climate' ? ambient : undefined) ??
    readings.find((r) => r.entity === main && !r.attribute) ??
    priority.map((k) => readings.find((r) => r.kind === k)).find(Boolean) ??
    readings.find((r) => !r.entity.diagnostic && r.kind !== 'battery') ??
    readings[0]!
  const favorite = saved?.favorite ?? entities.some((d) => d.favorite)
  const alias = saved?.alias ?? (entities.length === 1 ? entities[0]?.alias : undefined)
  const preferences = {
    id,
    alias,
    favorite,
    roomSize: saved?.roomSize,
    primary: preferred?.id,
    readings: sources.map((r) => r.id),
  }
  return {
    id,
    areaId,
    area,
    device,
    favorite,
    name: alias || device.name,
    preferences,
    kind,
    primary,
    sources,
    readings,
    controls: targets,
  }
}

export function cards(config: Pick<PanelConfig, 'devices' | 'cards'>) {
  return physicalDevices(config.devices).map((d) =>
    makeCard(
      d,
      config.cards?.find((p) => p.id === d.id),
    ),
  )
}

export function versionTwo(config: PanelConfig): PanelConfig {
  return { ...config, version: 2, cards: cards(config).map((c) => c.preferences) }
}

export function readingValue(r: Reading) {
  const d = r.fallback && !available(r.entity.state) ? r.fallback : r.entity
  if (r.batteryAlert) {
    const alert = r.batteryAlert.state
    if (available(d.state)) return displayed(d) + (alert === 'on' ? ' · Baja' : '')
    if (alert === 'on') return 'Baja'
    if (alert === 'off') return 'Normal'
  }
  if (!available(d.state)) return 'No disponible'
  if (d.domain !== 'climate') return displayed(d)
  if (!r.attribute) return climateLabel(d.hvac_action || d.state!)
  const value = d[r.attribute]
  return value == null ? 'No disponible' : value + ' ' + r.unit
}

export function summary(card: DeviceCard) {
  if (card.kind !== 'strip' || card.preferences.primary) return readingValue(card.primary)
  const outlets = card.controls.filter((d) => d.domain === 'switch')
  const online = outlets.filter((d) => available(d.state))
  if (!online.length) return 'No disponible'
  return online.filter((d) => d.state === 'on').length + ' de ' + online.length + ' activos'
}

/** Una regleta y los dispositivos con lecturas adicionales conservan el detalle. */
export function hasDetail(card: DeviceCard) {
  if (card.kind === 'router') return false
  if (card.kind === 'printer' || card.kind === 'vacuum') return true
  return card.controls.length > 0 && !simpleSwitch(card)
}

export function simpleSwitch(card: DeviceCard) {
  const control = card.controls[0]
  return card.readings.length === 1 && card.controls.length === 1 && control?.domain === 'switch'
    ? control
    : undefined
}
