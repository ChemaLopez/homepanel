import { useEffect, useState } from 'react'
import type { RouterLive } from '@homepanel/schema/domain/api.ts'
import { readRouter } from '../api-client/router'

export const routerSourceLabels: Record<RouterLive['status'], string> = {
  ready: 'Solo lectura · Home Assistant',
  connecting: 'Conectando con Home Assistant…',
  offline: 'Sin conexión con Home Assistant',
  unconfigured: 'Configura la conexión con Home Assistant en Inventario',
  'not-found': 'No se encontró un router compatible con lecturas UPnP',
  ambiguous: 'Home Assistant tiene varios routers compatibles con lecturas UPnP',
}

/** Consulta la sesión de Studio mientras la ficha está en modo de lecturas reales. */
export function useRouterLive(live: boolean) {
  const [snapshot, setSnapshot] = useState<RouterLive>({ status: 'connecting' })
  useEffect(() => {
    if (!live) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined

    async function poll() {
      try {
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(4500)])
        const result = await readRouter(signal)
        if (!controller.signal.aborted) setSnapshot(result)
      } catch {
        if (!controller.signal.aborted) setSnapshot({ status: 'offline' })
      }
      if (!controller.signal.aborted) timer = setTimeout(poll, 5000)
    }

    void poll()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [live])
  return snapshot
}
