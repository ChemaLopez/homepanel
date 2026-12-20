import type { ClimateValues, ClimateControl } from '../../domain/climate.ts'
import type { LightControl, LightValues } from '../../domain/device.ts'
import type { Catalog } from '../../domain/panel.ts'

interface Attributes extends LightValues, ClimateValues {
  hvac_modes?: string[]
  fan_modes?: string[]
  min_temp?: number
  max_temp?: number
  target_temp_step?: number
  supported_features?: number

  friendly_name?: string
  supported_color_modes?: string[]
  effect_list?: string[]
  unit_of_measurement?: string
  device_class?: string
  min_color_temp_kelvin?: number
  max_color_temp_kelvin?: number
}
export interface State {
  entity_id: string
  state: string
  attributes?: Attributes
}
export interface Area {
  area_id: string
  name: string
}
export interface PhysicalDevice {
  id: string
  area_id?: string | null
}
export interface Entry {
  entity_id: string
  id?: string
  device_id?: string | null
  area_id?: string | null
  name?: string | null
  disabled_by?: string | null
  hidden_by?: string | null
}

function lighting(a: Attributes) {
  const modes = a.supported_color_modes ?? []
  const controls: LightControl[] = []
  if (modes.some((m) => !['onoff', 'unknown', 'white'].includes(m))) controls.push('brightness')
  if (modes.some((m) => ['rgb', 'rgbw', 'rgbww', 'xy', 'hs'].includes(m))) controls.push('rgb_color')
  if (modes.includes('color_temp')) controls.push('color_temp_kelvin')
  const effects = a.effect_list ?? []
  if (effects.length) controls.push('effect')
  return {
    controls,
    effects,
    min: a.min_color_temp_kelvin || 2000,
    max: a.max_color_temp_kelvin || 6500,
    brightness: a.brightness,
    rgb_color: a.rgb_color,
    color_temp_kelvin: a.color_temp_kelvin,
    effect: a.effect,
  }
}

function climate(a: Attributes) {
  const modes = a.hvac_modes ?? []
  const fans = a.fan_modes ?? []
  const controls: ClimateControl[] = []
  const min = a.min_temp ?? 0,
    max = a.max_temp ?? 0
  if (max > min && (typeof a.temperature === 'number' || (a.supported_features ?? 0) & 1))
    controls.push('temperature')
  if (modes.length) controls.push('hvac_mode')
  if (fans.length) controls.push('fan_mode')
  return {
    modes,
    fans,
    controls,
    min,
    max,
    step: a.target_temp_step && a.target_temp_step > 0 ? a.target_temp_step : 1,
    current_temperature: a.current_temperature,
    temperature: a.temperature,
    fan_mode: a.fan_mode,
    hvac_action: a.hvac_action,
  }
}

export function discover(
  states: State[],
  areas: Area[],
  devices: PhysicalDevice[],
  entries: Entry[],
  temperatureUnit = '°',
): Catalog {
  const rooms = new Map(areas.map((a) => [a.area_id, a.name]))
  const deviceRooms = new Map(devices.map((d) => [d.id, d.area_id]))
  const registry = new Map(entries.map((e) => [e.entity_id, e]))
  const catalog: Catalog = []
  for (const { entity_id: id, state, attributes: a = {} } of states) {
    const domain = id.split('.')[0]
    const entry = registry.get(id)
    if (entry?.disabled_by || entry?.hidden_by) continue
    const room = entry?.area_id || deviceRooms.get(entry?.device_id ?? '') || '-'
    const entity = { id, key: entry?.id, name: entry?.name || a.friendly_name || id }
    if (domain === 'todo') {
      catalog.push({ ...entity, domain })
      continue
    }
    const base = {
      ...entity,
      area: rooms.get(room) || 'Sin estancia',
      areaId: rooms.has(room) ? room : '-',
      state,
      unit: a.unit_of_measurement || '',
      kind: a.device_class || '',
    }
    if (domain === 'climate')
      catalog.push({ ...base, domain, unit: base.unit || temperatureUnit, ...climate(a) })
    if (domain === 'light') catalog.push({ ...base, domain, ...lighting(a) })
    if (domain === 'sensor' || domain === 'binary_sensor' || domain === 'switch')
      catalog.push({ ...base, domain, controls: [], effects: [] })
  }
  return catalog.sort((a, b) => {
    const areaA = a.domain === 'todo' ? '' : a.area
    const areaB = b.domain === 'todo' ? '' : b.area
    return areaA.localeCompare(areaB, 'es') || a.name.localeCompare(b.name, 'es')
  })
}
