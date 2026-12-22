import { discover, registriesSchema, statesSchema } from '@homepanel/schema'
import type { Credentials, Discovery } from '@homepanel/schema/domain/api.ts'

/** Mantiene una única sesión de lectura. Los cambios de registro invalidan la caché. */
export function session() {
  let current: WebSocket | undefined, cache: Discovery | undefined, retry: ReturnType<typeof setTimeout>
  function connect(credentials: Credentials, reconnecting = false): Promise<Discovery> {
    clearTimeout(retry)
    current?.close()
    cache = undefined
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
        reject(Error('No se pudo leer Home Assistant'))
        if (current !== ws) return
        cache = undefined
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
              const states = statesSchema.parse(
                (results.get(5) as { entity_id: string }[]).filter((s) => supported(s.entity_id)),
              )
              const config = results.get(4) as { unit_system?: { temperature: string } }
              const unit = config.unit_system?.temperature
              const excluded: Discovery['excluded'] = []
              cache = { catalog: discover(states, ...regs, unit, excluded), excluded }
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
                  if (!supported(entity_id)) return
                  const updated = new_state
                    ? discover(statesSchema.parse([new_state]), ...regs, unit)[0]
                    : undefined
                  cache.catalog = cache.catalog.filter((e) => e.id !== entity_id)
                  if (updated) cache.catalog.push(updated)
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
    close() {
      clearTimeout(retry)
      const ws = current
      current = undefined
      cache = undefined
      ws?.close()
    },
  }
}
function supported(id: string) {
  return /^(todo|climate|light|sensor|binary_sensor|switch|cover|fan|valve)\./.test(id)
}
