import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'
import type { PanelConfig, PanelHistory } from '../../domain/panel.ts'
import { readSettings, migrate } from './settings.ts'
import { validate } from './validate.ts'

function write(file: string, content: string) {
  writeFileSync(file + '.tmp', content, { mode: 0o600 })
  renameSync(file + '.tmp', file)
}

function read(file: string): PanelConfig | false {
  if (!existsSync(file)) return false
  const config: unknown = JSON.parse(readFileSync(file, 'utf8'))
  validate(config)
  return config
}

export function panelStore(firmware: string, storage: string) {
  const draft = join(storage, 'panel.config.json')
  const active = join(storage, 'active.json')
  const previous = join(storage, 'previous.json')
  const candidate = join(storage, 'candidate.bin')
  const settings = () => readSettings(join(firmware, 'settings.yaml'))

  function history(): PanelHistory {
    return { config: read(draft) || migrate(settings()), previous: read(previous), active: read(active) }
  }

  function saveDraft(config: PanelConfig, yaml: string) {
    mkdirSync(storage, { recursive: true, mode: 0o700 })
    const json = JSON.stringify(
      config,
      (key, value) =>
        [
          'state',
          'temperature',
          'current_temperature',
          'hvac_action',
          'fan_mode',
          'brightness',
          'rgb_color',
          'color_temp_kelvin',
          'effect',
          'missing',
        ].includes(key)
          ? undefined
          : value,
      2,
    )
    if (existsSync(draft)) copyFileSync(draft, previous)
    write(draft, json)
    write(join(firmware, 'panel.yaml'), yaml)
  }

  function confirm() {
    if (existsSync(active)) {
      copyFileSync(active, join(storage, 'previous-active.json'))
      copyFileSync(join(storage, 'active.bin'), join(storage, 'previous-active.bin'))
    }
    renameSync(candidate, join(storage, 'active.bin'))
    write(active, readFileSync(draft, 'utf8'))
  }
  return { settings, history, saveDraft, candidate, confirm }
}
