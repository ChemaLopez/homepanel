import type { Credentials } from '../../domain/api.ts'
import { discover, type Area, type PhysicalDevice, type Entry, type State } from './catalog.ts'

type Registries = [Area[], PhysicalDevice[], Entry[]]
function registries(base: URL, token: string) {
  const url = new URL('api/websocket', base)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return new Promise<Registries>((resolve, reject) => {
    const ws = new WebSocket(url)
    const timer = setTimeout(() => finish('Tiempo de espera agotado'), 15000)
    const names = ['area', 'device', 'entity']
    const results: unknown[][] = []
    function finish(error?: string) {
      clearTimeout(timer)
      ws.onclose = ws.onerror = ws.onmessage = null
      ws.close()
      if (error) reject(Error(error))
      else resolve(results as Registries)
    }
    const send = (msg: object) => ws.send(JSON.stringify(msg))
    ws.onerror = ws.onclose = () => finish('No se pudo conectar al WebSocket')
    ws.onmessage = ({ data }) => {
      try {
        const msg = JSON.parse(String(data))
        if (msg.type === 'auth_required') return send({ type: 'auth', access_token: token })
        if (msg.type === 'auth_invalid') return finish('Token rechazado')
        if (msg.type === 'result' && msg.id === results.length + 1) {
          if (!msg.success || !Array.isArray(msg.result))
            return finish('Sin acceso a los registros de Home Assistant')
          results.push(msg.result)
        } else if (msg.type !== 'auth_ok') return
        if (results.length === names.length) return finish()
        send({ id: results.length + 1, type: 'config/' + names[results.length] + '_registry/list' })
      } catch {
        finish('Respuesta inválida de Home Assistant')
      }
    }
  })
}

export async function inventory({ url, token }: Credentials) {
  const base = new URL(url.replace(/\/+$/, '') + '/')
  const response = await fetch(new URL('api/states', base), {
    headers: { Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(15000),
    redirect: 'error',
  })
  if (!response.ok) throw Error('Home Assistant respondió HTTP ' + response.status)
  const states = await response.json()
  if (!Array.isArray(states)) throw Error('Respuesta inválida de Home Assistant')
  let unit = '°'
  if (states.some((s) => s.entity_id?.startsWith('climate.'))) {
    try {
      const config = await fetch(new URL('api/config', base), {
        headers: { Authorization: 'Bearer ' + token },
        signal: AbortSignal.timeout(5000),
        redirect: 'error',
      })
      if (config.ok) {
        const data = (await config.json()) as { unit_system?: { temperature?: string } }
        unit = data.unit_system?.temperature || unit
      }
    } catch {
      /* La unidad es opcional cuando el usuario solo puede consultar estados. */
    }
  }
  return discover(states as State[], ...(await registries(base, token)), unit)
}
