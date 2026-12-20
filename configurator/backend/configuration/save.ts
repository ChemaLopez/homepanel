import type { SaveMode, Report } from '../../domain/api.ts'
import { generate } from '../firmware/generate.ts'
import type { installer } from '../firmware/deploy.ts'
import type { panelStore } from './store.ts'
import { validate } from './validate.ts'

export function panelWriter(store: ReturnType<typeof panelStore>, deploy: ReturnType<typeof installer>) {
  let busy = false
  return async function save(input: unknown, mode: SaveMode, report: Report) {
    if (busy) return false
    busy = true
    try {
      validate(input)
      const settings = store.settings()
      store.saveDraft(input, generate(input, settings))
      report('Borrador guardado · firmware/panel.yaml')
      if (mode === 'deploy') {
        await deploy(settings.device_name, store.candidate, report)
        store.confirm()
        report('OTA completada · puerto 6053 disponible', 'complete')
      }
      return true
    } finally {
      busy = false
    }
  }
}
