import type { VacuumAction } from '@homepanel/schema/domain/appliance.ts'
import { actionLabels } from '@homepanel/schema/domain/actuator.ts'
import type { ClimateControl } from '@homepanel/schema/domain/climate.ts'
import type { LightControl } from '@homepanel/schema/domain/device.ts'

export const labels: Record<
  VacuumAction | LightControl | ClimateControl | keyof typeof actionLabels,
  string
> = {
  ...actionLabels,
  start: 'Iniciar',
  pause: 'Pausar',
  stop: 'Detener',
  return_to_base: 'Volver a la base',
  set_fan_speed: 'Potencia',
  temperature: 'Temperatura objetivo',
  hvac_mode: 'Modo',
  fan_mode: 'Ventilador',
  brightness: 'Brillo',
  color_temp_kelvin: 'Temperatura',
  rgb_color: 'Color',
  effect: 'Efectos',
}
