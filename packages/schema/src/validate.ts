import { vacuumActions, isProfile } from './domain/appliance.ts'
import { attributes } from './domain/adapters.ts'
import { actions, actuator } from './domain/actuator.ts'
import { physicalDevices, readingsFor } from './domain/card.ts'
import type { Device } from './domain/device.ts'
import { climateControls, type ClimateControl } from './domain/climate.ts'
import type { LightControl } from './domain/device.ts'
import type { PanelConfig } from './domain/panel.ts'

const validId = /^(climate|light|sensor|binary_sensor|switch|fan|cover|valve|vacuum)\.[a-z0-9_]+$/

export function validate(input: unknown): asserts input is PanelConfig {
  if (
    !input ||
    typeof input !== 'object' ||
    !('version' in input) ||
    (input.version !== 1 && input.version !== 2) ||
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
    if (
      typeof d.domain !== 'string' ||
      [d.deviceId, d.deviceName, d.key, d.alias, d.kind, d.unit, d.metric].some(
        (v) => v !== undefined && typeof v !== 'string',
      ) ||
      [d.favorite, d.diagnostic].some((v) => v !== undefined && typeof v !== 'boolean')
    )
      throw Error('Metadatos de entidad inválidos')
    if (d.profile !== undefined && !isProfile(d.profile)) throw Error('Perfil inválido')
    if (d.domain === 'vacuum') {
      if (
        !Number.isSafeInteger(d.features) ||
        d.features < 0 ||
        d.features > 0x7fffffff ||
        !Array.isArray(d.speeds) ||
        !d.speeds.every((v: unknown) => typeof v === 'string') ||
        JSON.stringify(d.controls) !== JSON.stringify(vacuumActions(d.features, d.speeds))
      )
        throw Error('Capacidades de aspiración inválidas')
      continue
    }
    if (actuator(d)) {
      if (
        !Number.isSafeInteger(d.features) ||
        d.features < 0 ||
        !Array.isArray(d.presets) ||
        !d.presets.every((v) => typeof v === 'string') ||
        !Number.isFinite(d.percentageStep) ||
        d.percentageStep <= 0 ||
        d.percentageStep > 100 ||
        !Array.isArray(d.positions) ||
        !d.positions.every(
          (v) =>
            d.domain !== 'fan' &&
            (v === 'current_position' || (d.domain === 'cover' && v === 'current_tilt_position')),
        ) ||
        JSON.stringify(actions(d.domain, d.features, d.presets)) !== JSON.stringify(d.controls)
      )
        throw Error('Capacidades de actuador inválidas')
      continue
    }
    if (d.domain === 'climate') {
      if (
        d.readings !== undefined &&
        (!Array.isArray(d.readings) ||
          new Set(d.readings).size !== d.readings.length ||
          !d.readings.every((k: string) => ['current_temperature', 'current_humidity'].includes(k)))
      )
        throw Error('Lecturas de climatización inválidas')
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
  if ('cards' in input && input.cards !== undefined) {
    if (input.version !== 2 || !Array.isArray(input.cards)) throw Error('Tarjetas inválidas')
    const groups = new Map(physicalDevices(input.devices as Device[]).map((d) => [d.id, d]))
    for (const p of input.cards) {
      const group = groups.get(p?.id)
      if (
        !group ||
        !Array.isArray(p.readings) ||
        (p.alias !== undefined && typeof p.alias !== 'string') ||
        (p.favorite !== undefined && typeof p.favorite !== 'boolean')
      )
        throw Error('Tarjeta inválida o duplicada')
      if (
        p.roomSize !== undefined &&
        (!Number.isInteger(p.roomSize?.columns) ||
          !Number.isInteger(p.roomSize?.rows) ||
          p.roomSize.columns < 1 ||
          p.roomSize.columns > 8 ||
          p.roomSize.rows < 1 ||
          p.roomSize.rows > 4)
      )
        throw Error('Tamaño de habitación inválido')
      groups.delete(p.id)
      const allowed = new Set(readingsFor(group).map((r) => r.id))
      if (
        new Set(p.readings).size !== p.readings.length ||
        p.readings.some((id: string) => !allowed.has(id)) ||
        group.entities.some((d) => !p.readings.includes(d.id)) ||
        (p.primary !== undefined && !p.readings.includes(p.primary))
      )
        throw Error('Selección de lecturas inválida')
    }
  }
}
