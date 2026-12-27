import type { Device } from '../shared/panel-contract.ts'
import { readingState } from '../shared/reading-state.ts'
import { HumidityMetadata } from './humidity.contract.ts'

export function normalizeHumidityState(entity: Device, offline: boolean) {
  if (entity.domain === HumidityMetadata.domain) return readingState(entity, offline)
}
