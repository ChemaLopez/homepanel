import { endpoint, json } from '../../server/core/http.ts'
import { runtime } from '../../server/core/runtime.ts'

export const GET = endpoint(() => {
  const { db, configured, settings } = runtime()
  return json(db.panels().map((panel) => ({ ...panel, active: panel.id === settings.device_name, configured })))
})
