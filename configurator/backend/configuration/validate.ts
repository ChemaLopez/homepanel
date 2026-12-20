import { climateControls, type ClimateControl } from '../../domain/climate.ts'
import type { LightControl } from '../../domain/device.ts'
import type { PanelConfig } from '../../domain/panel.ts'

// El orden también identifica los atributos en la tabla de estados del firmware.
export const attributes: LightControl[] = ['brightness', 'color_temp_kelvin', 'rgb_color', 'effect']
const validId = /^(climate|light|sensor|binary_sensor|switch)\.[a-z0-9_]+$/

export function validate(input: unknown): asserts input is PanelConfig {
  if (
    !input ||
    typeof input !== 'object' ||
    !('version' in input) ||
    input.version !== 1 ||
    !('todo' in input) ||
    typeof input.todo !== 'string' ||
    !/^todo\.[a-z0-9_]+$/.test(input.todo)
  )
    throw Error('Selecciona una lista de tareas')
  if (!('devices' in input) || !Array.isArray(input.devices))
    throw Error('Selección de dispositivos inválida')
  const seen = new Set<string>()
  for (const d of input.devices) {
    if (
      !d ||
      typeof d.id !== 'string' ||
      !validId.test(d.id) ||
      !d.id.startsWith(d.domain + '.') ||
      seen.has(d.id)
    )
      throw Error('Identificador incorrecto o duplicado')
    seen.add(d.id)
    if (typeof d.area !== 'string' || typeof d.areaId !== 'string' || typeof d.name !== 'string')
      throw Error('Falta el nombre o la estancia del dispositivo')
    if (d.domain === 'climate') {
      if (
        !Array.isArray(d.controls) ||
        !d.controls.every((key: ClimateControl) => climateControls.includes(key)) ||
        ![d.min, d.max, d.step].every(Number.isFinite) ||
        d.step <= 0 ||
        (d.controls.includes('temperature') && d.min >= d.max) ||
        ![d.modes, d.fans].every(
          (list) => Array.isArray(list) && list.every((v) => typeof v === 'string'),
        )
      )
        throw Error('Configuración de climatización inválida')
      continue
    }
    if (
      !Array.isArray(d.controls) ||
      !d.controls.every((a: LightControl) => attributes.includes(a) && d.domain === 'light') ||
      !Array.isArray(d.effects) ||
      !d.effects.every((effect: unknown) => typeof effect === 'string')
    )
      throw Error('Control inválido')
  }
}
