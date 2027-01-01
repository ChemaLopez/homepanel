import type { TileProps } from './catalog-contract.ts'
import type { ReadingState } from './reading-state.ts'
import { EntityTile } from './tiles.tsx'

export function SensorTile(props: TileProps<ReadingState> & { kind: 'temperature' | 'humidity' }) {
  return <EntityTile appearance={props.appearance} name={props.name} images={props.images} compactIllustration={props.kind === 'temperature'}
    value={props.state.status === 'offline' ? props.state.reading : props.reading} />
}
