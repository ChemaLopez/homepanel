import type { TileProps } from '../shared/catalog-contract.ts'
import { roomReadingFace } from '../shared/panel-contract.ts'
import type { ReadingState } from '../shared/reading-state.ts'
import { RoomTile } from '../shared/tiles.tsx'

export function WindowTile(props: TileProps<ReadingState>) {
  if (props.surface !== 'room') return null
  const { appearance, name, images, state } = props
  const { width, height } = appearance.bounds
  // El contacto utiliza la composición ilustrada de Habitaciones.
  const face = appearance.face ?? roomReadingFace(width, height, appearance.illustrated)
  return <RoomTile appearance={{ ...appearance, face }} name={name} images={images} value={state.reading} />
}
