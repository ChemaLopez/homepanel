import type { APIRoute } from 'astro'
import { action, definitions, identifier, jobRequest } from '@homepanel/schema'
import { ZodError } from 'zod'
import { homeAssistantRuntime, runtime } from '../../runtime.ts'
import { input } from '../../input.ts'
import { stream } from '../../modules/publishing/queue.ts'
import { download } from '../../modules/publishing/artifacts.ts'
import { openapi } from '../../openapi.ts'

const json = Response.json.bind(Response)
const missing = () => json({ error: 'Recurso desconocido' }, { status: 404 })

export const ALL: APIRoute = async ({ params, request, url }) => {
  const [family, id = '', child, extra] = params.path?.split('/') ?? []
  const get = request.method === 'GET'
  if (extra !== undefined) return missing()
  try {
    if (family === 'ha' && !child) {
      const { credentials, ha } = homeAssistantRuntime()
      if (get && id === 'connection') return json(credentials.info)
      if (get && id === 'inventory') return json(ha.read() ?? null)
      if (get && id === 'router')
        return json(ha.readRouter(() => credentials.info.hasToken ? credentials.resolve({}) : undefined))
      if (request.method === 'POST' && id === 'connect')
        return json(await ha.connect(credentials.resolve(await input(request))))
      return missing()
    }
    const { db, enqueue, storage, configured, settings } = runtime()
    if (get && !id) {
      if (family === 'health') return json({ ok: true })
      if (family === 'openapi.json') return json(openapi)
      if (family === 'components') return json(definitions)
      if (family === 'panels')
        return json(
          db.panels().map((p) => ({ ...p, active: p.id === settings.device_name, configured })),
        )
      if (family === 'designs') return json(db.designs())
    }
    if (family === 'designs' && identifier.safeParse(id).success) {
      if (get && child === 'screen')
        return json(db.screen(id, Number(process.env.PANEL_REFERENCE_REVISION ?? 2)))
      if (get && child === 'revisions') return json(db.revisions(id))
      if (get && !child)
        return json(db.read(id, Number(url.searchParams.get('revision')) || undefined) ?? null)
      if (request.method === 'PUT' && !child) return json(db.save(await input(request), id))
      if (request.method === 'POST' && child) {
        const mode = action.parse(child)
        const { revision, confirm } = jobRequest.parse(await input(request))
        if (!db.read(id, revision)) return missing()
        if (!configured)
          return json(
            { error: 'Prepara settings.yaml y secrets.yaml antes de usar ESPHome' },
            { status: 409 },
          )
        if (mode === 'publish' && !confirm)
          return json({ error: 'Confirma la instalación OTA' }, { status: 409 })
        return json(enqueue(revision, mode), { status: 202 })
      }
    }
    if (get && family === 'jobs' && db.job(id)) {
      if (!child) return json(db.job(id))
      if (child === 'events')
        return stream(db, id, Number(request.headers.get('Last-Event-ID')) || 0)
    }
    if (get && family === 'artifacts' && (!child || child === 'manifest.json'))
      return await download(db, storage, id, !!child)
    return missing()
  } catch (e) {
    const error =
      e instanceof ZodError
        ? e.issues[0]?.message
        : family === 'ha'
          ? 'Comprueba la conexión y los permisos de Home Assistant'
          : 'Petición inválida'
    return json({ error }, { status: e instanceof RangeError ? 413 : 400 })
  }
}
