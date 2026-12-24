import type { Profile, Vacuum } from './appliance.ts'
import type { Actuator } from './actuator.ts'
import { climateLabel, type Climate } from './climate.ts'
export interface Entity {
  id: string
  key?: string | undefined
  name: string
}

export type RGB = [number, number, number]
export interface LightValues {
  brightness?: number | null | undefined
  color_temp_kelvin?: number | null | undefined
  rgb_color?: RGB | null | undefined
  effect?: string | null | undefined
}
export type LightControl = keyof LightValues

export interface BaseDevice extends Entity {
  profile?: Profile | undefined
  metric?: string | undefined
  deviceId?: string | undefined
  deviceName?: string | undefined
  diagnostic?: boolean
  areaId: string
  area: string
  state?: string | undefined
  alias?: string | undefined
  favorite?: boolean | undefined
  missing?: boolean
  unit?: string
  kind?: string
}

export interface Light extends BaseDevice, LightValues {
  domain: 'light'
  controls: LightControl[]
  effects: string[]
  min?: number | undefined
  max?: number | undefined
}

export type DeviceEntity =
  | Vacuum
  | Actuator
  | Light
  | Climate
  | (BaseDevice & {
      domain: 'switch' | 'sensor' | 'binary_sensor'
      controls: []
      effects: []
    })

export type Device = DeviceEntity
export const available = (state?: string) => !!state && !['unknown', 'unavailable'].includes(state)
export const title = (d: Device) => d.alias || d.name

export function displayed(d: Device): string {
  if (!available(d.state)) return 'No disponible'
  if (d.domain === 'climate') {
    const current = d.current_temperature
    return climateLabel(d.state || '') + (current == null ? '' : ' · ' + current + (d.unit || '°'))
  }
  if (d.domain === 'cover' || d.domain === 'valve') {
    const names: Record<string, string> = {
      open: 'Abierta',
      closed: 'Cerrada',
      opening: 'Abriendo',
      closing: 'Cerrando',
    }
    return names[d.state!] ?? d.state!
  }
  if (d.domain === 'vacuum') return d.state!
  if (d.domain === 'sensor') return (d.state + ' ' + (d.unit || '')).trim()
  if (d.domain === 'binary_sensor') {
    const on = d.state === 'on'
    if (d.kind === 'battery') return on ? 'Sí' : 'No'
    if (['door', 'window', 'opening', 'garage_door'].includes(d.kind || ''))
      return on ? 'Abierta' : 'Cerrada'
    if (['occupancy', 'presence'].includes(d.kind || '')) return on ? 'Presencia' : 'Sin presencia'
    if (d.kind === 'motion') return on ? 'Movimiento' : 'Sin movimiento'
    return on ? 'Activo' : 'Inactivo'
  }
  if (d.state !== 'on') return 'Apagado'
  return d.domain === 'light' && d.brightness
    ? Math.round((d.brightness * 100) / 255) + ' %'
    : 'Encendido'
}

export function selectDevices(selected: Device[], group: Device[], checked: boolean) {
  const ids = new Set((checked ? selected : group).map((d) => d.id))
  return checked
    ? [...selected, ...group.filter((d) => !ids.has(d.id))]
    : selected.filter((d) => !ids.has(d.id))
}
