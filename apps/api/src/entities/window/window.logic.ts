import type { Device } from '../shared/panel-contract.ts'
import { readingState } from '../shared/reading-state.ts'
import { WindowMetadata } from './window.contract.ts'

export function normalizeWindowState(entity: Device, offline: boolean) {
  if (entity.domain === WindowMetadata.domain) return readingState(entity, offline)
}
