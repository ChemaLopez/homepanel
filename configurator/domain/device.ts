import { climateLabel, type Climate } from './climate.ts'
export interface Entity {
  id: string
  key?: string
  name: string
}

export type RGB = [number, number, number]
export interface LightValues {
  brightness?: number | null
  color_temp_kelvin?: number | null
  rgb_color?: RGB | null
  effect?: string | null
}
export type LightControl = keyof LightValues

export interface BaseDevice extends Entity {
  areaId: string
  area: string
  state?: string
  alias?: string
  favorite?: boolean
  missing?: boolean
  unit?: string
  kind?: string
}

export interface Light extends BaseDevice, LightValues {
  domain: 'light'
  controls: LightControl[]
  effects: string[]
  min?: number
  max?: number
}

export type Device =
  | Light
  | Climate
  | (BaseDevice & {
      domain: 'switch' | 'sensor' | 'binary_sensor'
      controls: []
      effects: []
    })

export type Preferences = Pick<Device, 'alias' | 'favorite'>
export const available = (state?: string) => !!state && !['unknown', 'unavailable'].includes(state)
export const title = (d: Device) => d.alias || d.name

export function displayed(d: Device): string {
  if (!available(d.state)) return 'No disponible'
  if (d.domain === 'climate') {
    const current = d.current_temperature
    return climateLabel(d.state || '') + (current == null ? '' : ' · ' + current + (d.unit || '°'))
  }
  if (d.domain === 'sensor') return (d.state + ' ' + (d.unit || '')).trim()
  if (d.domain === 'binary_sensor') {
    const on = d.state === 'on'
    if (['door', 'window', 'opening'].includes(d.kind || '')) return on ? 'Abierta' : 'Cerrada'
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
