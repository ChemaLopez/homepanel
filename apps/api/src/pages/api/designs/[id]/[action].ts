import { endpoint, json, missing, validateInput } from '../../../../server/core/http.ts'
import { runtime } from '../../../../server/core/runtime.ts'
import { action, identifier, jobRequest } from '@homepanel/schema'
import { input } from '../../../../server/core/input.ts'

export const POST = endpoint(async ({ params, request }) => {
  const { db, configured, enqueue } = runtime()
  const id = params.id ?? ''
  if (!identifier.safeParse(id).success) return missing()
  const mode = action.safeParse(params.action)
  if (!mode.success) return missing()
  const body = await input(request)
  const { revision, confirm } = validateInput(() => jobRequest.parse(body))
  if (!db.read(id, revision)) return missing()
  if (!configured)
    return json({ error: 'Prepara settings.yaml y secrets.yaml antes de usar ESPHome' }, { status: 409 })
  if (mode.data === 'publish' && !confirm)
    return json({ error: 'Confirma la instalación OTA' }, { status: 409 })
  return json(enqueue(revision, mode.data), { status: 202 })
})
