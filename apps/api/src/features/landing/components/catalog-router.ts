import { useEffect, useState } from 'react'
import type { RouterLive } from '@homepanel/schema/domain/api.ts'

export const routerSourceLabels: Record<RouterLive['status'], string> = {
  ready: 'Solo lectura · Home Assistant',
  connecting: 'Conectando con Home Assistant…',
  offline: 'Sin conexión con Home Assistant',
  unconfigured: 'Configura la conexión con Home Assistant en Inventario',
  'not-found': 'No se encontró un X50 con lecturas UPnP',
  ambiguous: 'Home Assistant tiene varios X50 con lecturas UPnP',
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
        const response = await fetch('/api/ha/router', { signal, cache: 'no-store' })
        if (!response.ok) throw new Error('No se pudo leer el X50')
        const result: RouterLive = await response.json()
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
