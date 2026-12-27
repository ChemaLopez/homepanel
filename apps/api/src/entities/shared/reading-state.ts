import { available, displayed, type Device } from './panel-contract.ts'

export type ReadingState = { status: 'ready' | 'unavailable' | 'offline'; reading: string }

export function readingState(entity: Device, offline: boolean): ReadingState {
  if (offline) return { status: 'offline', reading: 'Sin conexión' }
  if (!available(entity.state)) return { status: 'unavailable', reading: 'No disponible' }
  return { status: 'ready', reading: displayed(entity) }
}
