import { actuator, actuatorFields, features, parameters } from './actuator.ts'
import type { Reading } from './card.ts'
import { climateControls } from './climate.ts'
import type { DeviceEntity, LightControl } from './device.ts'

// El orden de cada lista determina los índices y las máscaras en card_state.h.
export const attributes: LightControl[] = ['brightness', 'color_temp_kelvin', 'rgb_color', 'effect']
export interface Operation {
  key: string
  service: string
  parameter?: string | undefined
}
interface Adapter {
  mask: number
  fields: (string | undefined)[]
  operations: Operation[]
}

function mask(keys: readonly string[], controls: readonly string[]) {
  return keys.reduce((bits, key, index) => (controls.includes(key) ? bits | (1 << index) : bits), 0)
}

export function adapter(d: DeviceEntity, readings: Reading[]): Adapter {
  if (d.domain === 'vacuum')
    return {
      mask: d.features,
      fields: d.controls.includes('set_fan_speed') ? ['fan_speed'] : [],
      operations: d.controls.map((key) => ({
        key,
        service: 'vacuum.' + key,
        parameter: key === 'set_fan_speed' ? 'fan_speed' : undefined,
      })),
    }
  if (actuator(d)) {
    const bits: Record<string, number> = features[d.domain]
    return {
      mask: d.controls.reduce((mask, key) => mask | bits[key]!, 0),
      fields: actuatorFields(d),
      operations: d.controls.map((key) => ({
        key,
        service: d.domain + '.' + key,
        parameter: parameters[key],
      })),
    }
  }
  if (d.domain === 'climate') {
    const selected = (field: string) =>
      readings.some((r) => r.entity === d && r.attribute === field)
    return {
      mask: mask(climateControls, d.controls),
      fields: [
        d.controls.includes('temperature') ? 'temperature' : undefined,
        selected('current_temperature') ? 'current_temperature' : undefined,
        d.controls.includes('fan_mode') ? 'fan_mode' : undefined,
        'hvac_action',
        selected('current_humidity') ? 'current_humidity' : undefined,
      ],
      operations: d.controls.map((key) => ({ key, service: 'climate.set_' + key, parameter: key })),
    }
  }
  const toggle = { key: 'toggle', service: 'homeassistant.toggle' }
  if (d.domain === 'light')
    return {
      mask: mask(attributes, d.controls),
      fields: attributes.map((key) => (d.controls.includes(key) ? key : undefined)),
      operations: [
        toggle,
        ...d.controls.map((key) => ({ key, service: 'light.turn_on', parameter: key })),
      ],
    }
  return { mask: 0, fields: [], operations: d.domain === 'switch' ? [toggle] : [] }
}
