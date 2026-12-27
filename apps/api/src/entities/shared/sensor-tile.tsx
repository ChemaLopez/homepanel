import type { TileProps } from './catalog-contract.ts'
import type { ReadingState } from './reading-state.ts'
import { HomeTile, RoomTile } from './tiles.tsx'

export function SensorTile(props: TileProps<ReadingState> & { kind: 'temperature' | 'humidity' }) {
  if (props.surface === 'home') {
    return <HomeTile kind={props.kind} config={props.config} bounds={props.bounds} images={props.images} value={props.state.reading} />
  }
  return <RoomTile appearance={props.appearance} name={props.name} images={props.images}
    value={props.state.status === 'offline' ? props.state.reading : props.reading} />
}
