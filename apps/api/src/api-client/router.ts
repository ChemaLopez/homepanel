import type { RouterLive } from '@homepanel/schema/domain/api.ts'

export async function readRouter(signal: AbortSignal): Promise<RouterLive> {
  const response = await fetch('/api/ha/router', { signal, cache: 'no-store' })
  if (!response.ok) throw new Error('No se pudo leer el router')
  return response.json()
}
