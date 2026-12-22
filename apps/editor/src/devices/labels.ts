import { actionLabels } from '@homepanel/domain/actuator.ts'
import type { ClimateControl } from '@homepanel/domain/climate.ts'
import type { LightControl } from '@homepanel/domain/device.ts'

export const labels: Record<LightControl | ClimateControl | keyof typeof actionLabels, string> = {
  ...actionLabels,
  temperature: 'Temperatura objetivo',
  hvac_mode: 'Modo',
  fan_mode: 'Ventilador',
  brightness: 'Brillo',
  color_temp_kelvin: 'Temperatura',
  rgb_color: 'Color',
  effect: 'Efectos',
}
