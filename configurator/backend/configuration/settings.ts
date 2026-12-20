import { readFileSync, existsSync } from 'node:fs'
import { parse } from 'yaml'
import type { PanelConfig } from '../../domain/panel.ts'

export interface Settings {
  device_name: string
  friendly_name: string
  timezone: string
  screen_timeout: string
  [field: string]: string | undefined
}
export function readSettings(path: string): Settings {
  if (!existsSync(path)) throw Error('Ejecuta primero python scripts/setup.py')
  const settings = parse(readFileSync(path, 'utf8'))
  if (
    !settings ||
    ['device_name', 'friendly_name', 'timezone', 'screen_timeout'].some(
      (key) => typeof settings[key] !== 'string',
    )
  )
    throw Error('Revisa los ajustes del panel en settings.yaml')
  return settings
}

export function migrate(settings: Settings): PanelConfig {
  const devices: PanelConfig['devices'] = []
  const legacy = [
    ['light_living_room', 'living_name'],
    ['light_kitchen', 'kitchen_name'],
    ['switch_office', 'office_name'],
    ['temperature_sensor', ''],
    ['humidity_sensor', ''],
  ] as const
  for (const [field, label] of legacy) {
    const id = settings[field]
    if (!id || devices.some((d) => d.id === id)) continue
    const domain = id.split('.')[0]
    if (domain !== 'light' && domain !== 'switch' && domain !== 'sensor' && domain !== 'binary_sensor')
      continue
    devices.push({
      id,
      domain,
      name: id,
      alias: settings[label] || '',
      area: 'Sin estancia',
      areaId: '-',
      favorite: true,
      controls: [],
      effects: [],
    })
  }
  return { version: 1, todo: settings.todo_entity || '', devices }
}
