import type { Device } from '../shared/panel-contract.ts'
import { readingState } from '../shared/reading-state.ts'
import { TemperatureMetadata } from './temperature.contract.ts'

export function normalizeTemperatureState(entity: Device, offline: boolean) {
  if (entity.domain === TemperatureMetadata.domain) return readingState(entity, offline)
}
