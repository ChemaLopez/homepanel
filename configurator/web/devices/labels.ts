import type { ClimateControl } from '../../domain/climate.ts'
import type { Device, LightControl } from '../../domain/device.ts'

export const types: Record<Device['domain'], string> = {
  climate: 'Climatización',
  light: 'Luces',
  switch: 'Interruptores',
  sensor: 'Sensores',
  binary_sensor: 'Sensores binarios',
}
export const labels: Record<LightControl | ClimateControl, string> = {
  temperature: 'Temperatura objetivo',
  hvac_mode: 'Modo',
  fan_mode: 'Ventilador',
  brightness: 'Brillo',
  color_temp_kelvin: 'Temperatura',
  rgb_color: 'Color',
  effect: 'Efectos',
}
