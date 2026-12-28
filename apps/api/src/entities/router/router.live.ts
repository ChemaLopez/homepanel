import type { RouterLive, RouterRate } from '../shared/panel-contract.ts'
import type { RouterReading, RouterState } from './router.contract.ts'

const format = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: false })
const formatWhole = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: false })

function reading(rate: RouterRate | null): RouterReading | undefined {
  if (!rate) return undefined
  const value = rate.value > 0 && rate.value < 0.01 ? '<0,01'
    : (rate.value >= 1000 ? formatWhole : format).format(rate.value)
  return { value, unit: rate.unit }
}

export function liveRouterState(snapshot: RouterLive): RouterState {
  const state = { title: 'Router X50', source: 'live' } as const
  if (snapshot.status !== 'ready')
    return { ...state, status: snapshot.status === 'offline' ? 'offline' : 'unavailable' }

  const status = snapshot.wan === 'on' ? 'connected' : snapshot.wan === 'off' ? 'wan-down' : 'unavailable'
  return {
    ...state, status, disabled: snapshot.disabled,
    down: reading(snapshot.down), up: reading(snapshot.up),
    externalIp: snapshot.externalIpDetected ? 'Detectada' : undefined,
  }
}
