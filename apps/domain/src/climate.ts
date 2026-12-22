import type { BaseDevice } from './device.ts'

export const climateControls = ['temperature', 'hvac_mode', 'fan_mode'] as const
export type ClimateControl = (typeof climateControls)[number]
export interface ClimateValues {
  temperature?: number | null | undefined
  current_humidity?: number | null | undefined
  current_temperature?: number | null | undefined
  fan_mode?: string | null | undefined
  hvac_action?: string | null | undefined
}
export interface Climate extends BaseDevice, ClimateValues {
  domain: 'climate'
  readings?: ('current_temperature' | 'current_humidity')[]
  controls: ClimateControl[]
  modes: string[]
  fans: string[]
  min: number
  max: number
  step: number
}
const names: Record<string, string> = {
  cool: 'Frío',
  heat: 'Calor',
  heat_cool: 'Mixto',
  off: 'Apagado',
  auto: 'Auto',
  fan_only: 'Ventilar',
  dry: 'Secar',
  low: 'Baja',
  medium: 'Media',
  middle: 'Media',
  high: 'Alta',
  on: 'Activo',
  idle: 'En espera',
  heating: 'Calentando',
  cooling: 'Enfriando',
  fan: 'Ventilando',
  drying: 'Secando',
  defrosting: 'Descongelando',
  preheating: 'Precalentando',
}
export const climateLabel = (key: string) => names[key] ?? key
export function adjustable(d: Climate) {
  return d.controls.includes('temperature') && !['off', 'dry', 'fan_only'].includes(d.state ?? '')
}
export function target(d: Climate, delta: number) {
  const value = d.temperature ?? d.current_temperature ?? (d.min + d.max) / 2
  const ticks = Math.round((value - d.min) / d.step) + delta
  return Number(Math.min(d.max, Math.max(d.min, d.min + ticks * d.step)).toFixed(2))
}
