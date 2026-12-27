import type { TileProps } from '../shared/catalog-contract.ts'
import type { ReadingState } from '../shared/reading-state.ts'
import { SensorTile } from '../shared/sensor-tile.tsx'
import { HumidityMetadata } from './humidity.contract.ts'

export function HumidityTile(props: TileProps<ReadingState>) {
  return <SensorTile {...props} kind={HumidityMetadata.kind} />
}
