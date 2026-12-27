import type { TileProps } from '../shared/catalog-contract.ts'
import { HomeTile, RoomTile, TileOpen } from '../shared/tiles.tsx'
import type { LightAction, LightState } from './light.contract.ts'
import { lightHomeReading } from './light.logic.ts'

export function LightTile(props: TileProps<LightState, LightAction>) {
  const { state, images, open, onAction } = props
  return <>
    {props.surface === 'home'
      ? <HomeTile kind="light-card" config={props.config} bounds={props.bounds} images={images} value={lightHomeReading(props.config, state)} />
      : <RoomTile appearance={props.appearance} name={props.name} images={images}
          value={state.status === 'offline' ? 'Sin conexión' : props.reading} caption={props.hasDetail ? 'Luz' : undefined}
          power={props.canToggle && props.appearance.face && !props.appearance.face.compact && state.status === 'ready'
            ? { on: state.on, toggle: onAction && (() => onAction({ type: 'toggle' })) } : undefined} />}
    {open && <TileOpen {...open} />}
  </>
}
