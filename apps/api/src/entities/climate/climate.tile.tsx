import type { TileProps } from '../shared/catalog-contract.ts'
import { climateLabel } from '../shared/panel-contract.ts'
import { HomeTile, RoomTile, TileOpen } from '../shared/tiles.tsx'
import type { ClimateAction, ClimateState } from './climate.contract.ts'
import { climateHomeReading } from './climate.logic.ts'

export function ClimateTile(props: TileProps<ClimateState, ClimateAction>) {
  const { state, images, open } = props
  const caption = state.status === 'ready' ? climateLabel(state.action || state.mode) : 'Clima'
  return <>
    {props.surface === 'home'
      ? <HomeTile kind="climate" config={props.config} bounds={props.bounds} images={images} value={climateHomeReading(props.config, state)} />
      : <RoomTile appearance={props.appearance} name={props.name} images={images}
          value={state.status === 'offline' ? state.reading : props.reading} caption={props.hasDetail ? caption : undefined} />}
    {open && <TileOpen {...open} />}
  </>
}
