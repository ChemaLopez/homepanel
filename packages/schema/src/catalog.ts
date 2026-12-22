import { z } from 'zod'
import { actions, type Actuator } from './domain/actuator.ts'
import type { ClimateControl } from './domain/climate.ts'
import type { LightControl } from './domain/device.ts'
import type { Catalog, Exclusion } from './domain/panel.ts'

const text = z.string().nullish()
const number = z.number().nullish()
const list = z.array(z.string()).nullish()
const attributes = z.object({
  preset_modes: list,
  percentage_step: number,
  hvac_modes: list,
  fan_modes: list,
  min_temp: number,
  max_temp: number,
  target_temp_step: number,
  supported_features: number,
  friendly_name: text,
  supported_color_modes: list,
  effect_list: list,
  unit_of_measurement: text,
  device_class: text,
  min_color_temp_kelvin: number,
  max_color_temp_kelvin: number,
  brightness: number,
  color_temp_kelvin: number,
  rgb_color: z.tuple([z.number(), z.number(), z.number()]).nullish(),
  effect: text,
  temperature: number,
  current_humidity: number,
  current_temperature: number,
  fan_mode: text,
  hvac_action: text,
  current_position: number,
  current_tilt_position: number,
  percentage: number,
  preset_mode: text,
  oscillating: z.boolean().nullish(),
  direction: text,
})
type Attributes = z.infer<typeof attributes>

/** Campos REST utilizados por el panel. Las integraciones ajenas pueden reutilizar nombres. */
export const statesSchema = z.array(
  z.object({
    entity_id: z.string(),
    state: z.string(),
    attributes: attributes.optional(),
  }),
)

/** Los tres resultados WebSocket siguen el orden de las solicitudes de registro. */
export const registriesSchema = z.tuple([
  z.array(z.object({ area_id: z.string(), name: z.string() })),
  z.array(
    z.object({ id: z.string(), name: text, name_by_user: text, disabled_by: text, area_id: text }),
  ),
  z.array(
    z.object({
      entity_id: z.string(),
      id: z.string().optional(),
      device_id: text,
      area_id: text,
      name: text,
      disabled_by: text,
      entity_category: text,
      hidden_by: text,
    }),
  ),
])
type Registries = z.infer<typeof registriesSchema>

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
  const readings = (['current_temperature', 'current_humidity'] as const).filter((k) => k in a)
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
    readings,
    current_humidity: a.current_humidity,
    current_temperature: a.current_temperature,
    temperature: a.temperature,
    fan_mode: a.fan_mode,
    hvac_action: a.hvac_action,
  }
}

/** Combina los estados con los registros y conserva la prioridad del área de la entidad. */
export function discover(
  states: z.infer<typeof statesSchema>,
  areas: Registries[0],
  devices: Registries[1],
  entries: Registries[2],
  temperatureUnit = '°',
  excluded?: Exclusion[],
): Catalog {
  const rooms = new Map(areas.map((a) => [a.area_id, a.name]))
  const registryDevices = new Map(devices.map((d) => [d.id, d]))
  const registry = new Map(entries.map((e) => [e.entity_id, e]))
  const catalog: Catalog = []
  // Las entidades deshabilitadas pueden faltar también en /api/states.
  if (excluded)
    for (const entry of entries) {
      if (
        entry.hidden_by ||
        entry.disabled_by ||
        registryDevices.get(entry.device_id ?? '')?.disabled_by
      )
        excluded.push({ id: entry.entity_id, key: entry.id })
    }
  for (const { entity_id: id, state, attributes: a = {} } of states) {
    const domain = id.split('.')[0]
    const entry = registry.get(id)
    const device = registryDevices.get(entry?.device_id ?? '')
    if (device?.disabled_by || entry?.disabled_by || entry?.hidden_by) continue
    const room = entry?.area_id || device?.area_id || '-'
    const entity = { id, key: entry?.id, name: entry?.name || a.friendly_name || id }
    if (domain === 'todo') {
      catalog.push({ ...entity, domain })
      continue
    }
    const base = {
      ...entity,
      deviceId: entry?.device_id || undefined,
      deviceName: device?.name_by_user || device?.name || undefined,
      diagnostic:
        a.device_class !== 'battery' &&
        !(/battery|batería/i.test(id + ' ' + entity.name) && a.unit_of_measurement === '%') &&
        (entry?.entity_category === 'diagnostic' ||
          a.device_class === 'signal_strength' ||
          a.unit_of_measurement === 'dBm' ||
          /_rssi$/.test(id)),
      area: rooms.get(room) || 'Sin estancia',
      areaId: rooms.has(room) ? room : '-',
      state,
      unit: a.unit_of_measurement || '',
      kind: a.device_class || '',
    }
    if (domain === 'climate')
      catalog.push({ ...base, domain, unit: base.unit || temperatureUnit, ...climate(a) })
    if (domain === 'fan' || domain === 'valve' || domain === 'cover') {
      const features = a.supported_features ?? 0
      const presets = a.preset_modes ?? []
      const positions: Actuator['positions'] = []
      if (domain !== 'fan' && ('current_position' in a || features & 4))
        positions.push('current_position')
      if (domain === 'cover' && ('current_tilt_position' in a || features & 128))
        positions.push('current_tilt_position')
      catalog.push({
        ...base,
        domain,
        features,
        presets,
        positions,
        effects: [],
        controls: actions(domain, features, presets),
        percentageStep:
          a.percentage_step && a.percentage_step > 0 ? Math.min(100, a.percentage_step) : 1,
        current_position: a.current_position,
        current_tilt_position: a.current_tilt_position,
        percentage: a.percentage,
        preset_mode: a.preset_mode,
        oscillating: a.oscillating,
        direction: a.direction,
      })
    }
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
