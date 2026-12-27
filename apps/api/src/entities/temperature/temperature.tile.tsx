import type { TileProps } from '../shared/catalog-contract.ts'
import type { ReadingState } from '../shared/reading-state.ts'
import { SensorTile } from '../shared/sensor-tile.tsx'
import { TemperatureMetadata } from './temperature.contract.ts'

export function TemperatureTile(props: TileProps<ReadingState>) {
  return <SensorTile {...props} kind={TemperatureMetadata.kind} />
}
