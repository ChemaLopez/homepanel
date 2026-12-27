import { available, climateLabel, source, title, type Component, type Device, type DeviceCard } from '../shared/panel-contract.ts'
import { readingState } from '../shared/reading-state.ts'
import type { ClimateState } from './climate.contract.ts'

export function normalizeClimateState(entity: Device, offline: boolean, card: DeviceCard): ClimateState | undefined {
  if (entity.domain !== 'climate') return undefined

  const reading = readingState(entity, offline)
  const sensor = card.readings.find((item) => item.kind === 'temperature' && item.entity.domain === 'sensor')?.entity
  const unit = entity.unit ?? ''
  const current = entity.current_temperature
  let ambient = '--'
  if (reading.status === 'ready') {
    if (sensor) {
      if (available(sensor.state)) ambient = sensor.state + (sensor.unit ?? '')
    } else if (current != null) ambient = current + unit
  }
  return {
    ...reading,
    title: title(entity),
    mode: reading.status === 'ready' ? entity.state! : 'off',
    action: entity.hvac_action,
    fan: entity.fan_mode,
    modes: entity.modes,
    fans: entity.fans,
    min: entity.min,
    max: entity.max,
    step: entity.step,
    temperature: entity.temperature,
    currentTemperature: current,
    currentHumidity: entity.current_humidity,
    ambient, unit,
    canAdjust: entity.controls.includes('temperature'),
  }
}

export function climateHomeReading(config: Component, state: ClimateState) {
  if (state.status !== 'ready') return state.reading
  switch (source(config)?.attribute) {
    case 'current_temperature':
      return state.currentTemperature == null ? 'No disponible' : `${state.currentTemperature} ${state.unit}`
    case 'current_humidity':
      return state.currentHumidity == null ? 'No disponible' : `${state.currentHumidity} %`
    default:
      return climateLabel(state.action && state.action !== 'None' ? state.action : state.mode)
  }
}

export function climateStepTemperature({ min, max, step }: ClimateState, temperature: number, direction: number) {
  const next = min + (Math.round((temperature - min) / step) + direction) * step
  return Number(Math.max(min, Math.min(max, next)).toFixed(2))
}
