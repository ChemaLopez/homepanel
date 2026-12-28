import type { TileProps } from '../shared/catalog-contract.ts'
import { EntityTile, TileOpen } from '../shared/tiles.tsx'
import type { LightAction, LightState } from './light.contract.ts'

export function LightTile(props: TileProps<LightState, LightAction>) {
  const { state, images, open, onAction } = props
  return <>
    <EntityTile appearance={props.appearance} name={props.name} images={images}
          value={state.status === 'offline' ? 'Sin conexión' : props.reading} caption={props.hasDetail ? 'Luz' : undefined}
          power={props.canToggle && props.appearance.face && !props.appearance.face.compact && state.status === 'ready'
            ? { on: state.on, toggle: onAction && (() => onAction({ type: 'toggle' })) } : undefined} />
    {open && <TileOpen {...open} />}
  </>
}
