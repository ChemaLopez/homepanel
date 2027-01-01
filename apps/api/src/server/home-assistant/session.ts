import { discover, registriesSchema, statesSchema } from '@homepanel/schema'
import type { Credentials, Discovery, RouterLive } from '@homepanel/schema/domain/api.ts'
import { HomeAssistantConnectionError } from './connection.ts'
import { routerReadings } from './router.ts'

/** Mantiene una única sesión de lectura. Los cambios de registro invalidan la caché. */
export function session() {
  let current: WebSocket | undefined,
    cache: Discovery | undefined,
    router: ReturnType<typeof routerReadings> | undefined,
    retry: ReturnType<typeof setTimeout>
  let started = false
  function connect(credentials: Credentials, reconnecting = false): Promise<Discovery> {
    started = true
    clearTimeout(retry)
    current?.close()
    cache = undefined
    router = undefined
    const url = new URL(credentials.url + '/api/websocket')
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    const ws = (current = new WebSocket(url))
    return new Promise((resolve, reject) => {
      let ready = false
      const results = new Map<number, unknown>()
      const timeout = setTimeout(() => disconnect(), 15000)
      function disconnect() {
        clearTimeout(timeout)
        ws.onclose = ws.onerror = ws.onmessage = null
        ws.close()
        reject(new HomeAssistantConnectionError('No se pudo leer Home Assistant'))
        if (current !== ws) return
        current = undefined
        cache = undefined
        router = undefined
        if (ready || reconnecting)
          retry = setTimeout(() => void connect(credentials, true).catch(() => {}), 5000)
      }
      ws.onerror = ws.onclose = disconnect
      const send = (data: object) => ws.send(JSON.stringify(data))
      ws.onmessage = ({ data }) => {
        if (ws !== current) return
        try {
          const msg = JSON.parse(String(data))
          if (msg.type === 'auth_required')
            return send({ type: 'auth', access_token: credentials.token })
          if (msg.type === 'auth_invalid') {
            reconnecting = false
            return disconnect()
          }
          if (msg.type === 'auth_ok') {
            const commands = [
              'config/area_registry/list',
              'config/device_registry/list',
              'config/entity_registry/list',
              'get_config',
              'get_states',
            ]
            commands.forEach((type, i) => send({ id: i + 1, type }))
            ;[
              'state_changed',
              'area_registry_updated',
              'entity_registry_updated',
              'device_registry_updated',
            ].forEach((event_type, i) => send({ id: i + 6, type: 'subscribe_events', event_type }))
          }
          if (msg.type === 'result') {
            if (!msg.success) return disconnect()
            results.set(msg.id, msg.result)
            if (results.size === 9) {
              const regs = registriesSchema.parse([results.get(1), results.get(2), results.get(3)])
              const all = results.get(5) as { entity_id: string }[]
              const states = statesSchema.parse(all.filter((s) => supported(s.entity_id)))
              const unsupported = new Set(
                all.map((s) => s.entity_id).filter((id) => !supported(id)),
              )
              const config = results.get(4) as { unit_system?: { temperature: string } }
              const unit = config.unit_system?.temperature
              const excluded: Discovery['excluded'] = []
              const catalog = discover(states, ...regs, unit, excluded)
              const hidden = regs[2].filter((e) => e.hidden_by).length
              router = routerReadings(regs[1], regs[2], states)
              cache = {
                catalog,
                excluded,
                summary: {
                  hidden,
                  disabled: excluded.length - hidden,
                  unsupported: unsupported.size,
                  diagnostic: catalog.filter(isDiagnostic).length,
                },
              }
              ready = true
              clearTimeout(timeout)
              resolve(cache)
              results.clear()
              ws.onmessage = ({ data }) => {
                if (!cache || ws !== current) return
                try {
                  const event = JSON.parse(String(data)).event
                  if (!event) return
                  if (event.event_type !== 'state_changed') return disconnect()
                  const { entity_id, new_state } = event.data
                  if (!supported(entity_id)) {
                    if (new_state) unsupported.add(entity_id)
                    else unsupported.delete(entity_id)
                    cache.summary.unsupported = unsupported.size
                    return
                  }
                  const states = new_state ? statesSchema.parse([new_state]) : []
                  router?.update?.(entity_id, states[0])
                  const updated = discover(states, ...regs, unit)[0]
                  const index = cache.catalog.findIndex((e) => e.id === entity_id)
                  if (index >= 0) {
                    if (isDiagnostic(cache.catalog[index]!)) cache.summary.diagnostic--
                    cache.catalog.splice(index, 1)
                  }
                  if (updated) {
                    if (isDiagnostic(updated)) cache.summary.diagnostic++
                    cache.catalog.splice(index < 0 ? cache.catalog.length : index, 0, updated)
                  }
                } catch {
                  disconnect()
                }
              }
            }
          }
        } catch {
          disconnect()
        }
      }
    })
  }
  return {
    connect,
    read: () => cache,
    readRouter(configuredCredentials: () => Credentials | undefined): RouterLive {
      if (router) return router.read()
      if (current) return { status: 'connecting' }
      if (started) return { status: 'offline' }
      const credentials = configuredCredentials()
      if (!credentials) return { status: 'unconfigured' }
      // Reutiliza la sesión que abre Inventario. Solo arranca la conexión de entorno si aún no existe.
      void connect(credentials, true).catch(() => {})
      return { status: 'connecting' }
    },
    close() {
      clearTimeout(retry)
      const ws = current
      current = undefined
      cache = undefined
      router = undefined
      started = false
      ws?.close()
    },
  }
}
function supported(id: string) {
  return /^(todo|climate|light|sensor|binary_sensor|switch|cover|fan|valve|vacuum)\./.test(id)
}

function isDiagnostic(entity: Discovery['catalog'][number]) {
  return entity.domain !== 'todo' && entity.diagnostic
}
