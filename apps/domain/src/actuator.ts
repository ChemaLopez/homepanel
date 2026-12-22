import type { BaseDevice, Device } from './device.ts'

// Las máscaras corresponden a EntityFeature de cada integración de HA.
export const features = {
  cover: {
    open_cover: 1,
    close_cover: 2,
    set_cover_position: 4,
    stop_cover: 8,
    open_cover_tilt: 16,
    close_cover_tilt: 32,
    stop_cover_tilt: 64,
    set_cover_tilt_position: 128,
  },
  valve: { open_valve: 1, close_valve: 2, set_valve_position: 4, stop_valve: 8 },
  fan: {
    set_percentage: 1,
    oscillate: 2,
    set_direction: 4,
    set_preset_mode: 8,
    turn_off: 16,
    turn_on: 32,
  },
}
export type ActuatorDomain = keyof typeof features
export type Action = { [K in ActuatorDomain]: keyof (typeof features)[K] }[ActuatorDomain]
export interface ActuatorValues {
  current_position?: number | null | undefined
  current_tilt_position?: number | null | undefined
  percentage?: number | null | undefined
  preset_mode?: string | null | undefined
  oscillating?: boolean | null | undefined
  direction?: string | null | undefined
}
export interface Actuator extends BaseDevice, ActuatorValues {
  domain: ActuatorDomain
  features: number
  controls: Action[]
  effects: []
  presets: string[]
  percentageStep: number
  positions: ('current_position' | 'current_tilt_position')[]
}

export function actions(domain: ActuatorDomain, mask: number, presets: string[]): Action[] {
  return Object.entries(features[domain])
    .filter(([key, bit]) => mask & bit && (key !== 'set_preset_mode' || presets.length))
    .map(([key]) => key as Action)
}

export function actuator(d: Device): d is Actuator {
  return d.domain === 'cover' || d.domain === 'valve' || d.domain === 'fan'
}

export function sensitive(d: Device) {
  return (
    d.domain === 'valve' ||
    (d.domain === 'cover' && ['door', 'gate', 'garage', 'window'].includes(d.kind || ''))
  )
}

export const parameters: Partial<Record<Action, string>> = {
  set_cover_position: 'position',
  set_valve_position: 'position',
  set_cover_tilt_position: 'tilt_position',
  set_percentage: 'percentage',
  oscillate: 'oscillating',
  set_direction: 'direction',
  set_preset_mode: 'preset_mode',
}

export function actuatorFields(d: Actuator) {
  return d.domain === 'fan'
    ? ['percentage', 'oscillating', 'direction', 'preset_mode'].map((field) =>
        d.controls.some((key) => parameters[key] === field) ? field : undefined,
      )
    : (['current_position', 'current_tilt_position'] as const).map((field) =>
        d.positions.includes(field) ? field : undefined,
      )
}

export const actionLabels: Record<Action, string> = {
  open_cover: 'Abrir',
  close_cover: 'Cerrar',
  stop_cover: 'Parar',
  set_cover_position: 'Posición',
  open_valve: 'Abrir',
  close_valve: 'Cerrar',
  stop_valve: 'Parar',
  set_valve_position: 'Posición',
  open_cover_tilt: 'Abrir láminas',
  close_cover_tilt: 'Cerrar láminas',
  stop_cover_tilt: 'Parar láminas',
  set_cover_tilt_position: 'Inclinación',
  turn_on: 'Encender',
  turn_off: 'Apagar',
  set_percentage: 'Velocidad',
  oscillate: 'Oscilación',
  set_direction: 'Sentido',
  set_preset_mode: 'Modo',
}
