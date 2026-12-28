import type { TileProps } from '../shared/catalog-contract.ts'
import { roomReadingFace } from '../shared/panel-contract.ts'
import type { ReadingState } from '../shared/reading-state.ts'
import { EntityTile } from '../shared/tiles.tsx'

export function WindowTile(props: TileProps<ReadingState>) {
  const { appearance, name, images, state } = props
  const { width, height } = appearance.bounds
  const face = appearance.face ?? roomReadingFace(width, height, appearance.illustrated)
  return <EntityTile appearance={{ ...appearance, face }} name={name} images={images} value={state.reading} />
}
