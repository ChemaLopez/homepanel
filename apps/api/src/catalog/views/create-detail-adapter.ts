import { createElement, type ComponentType, type ReactElement } from 'react'
import type { catalogExample, DetailAction, DetailInputs, DetailProps, Device, DeviceCard,
  EntityMetadata, TileInputs, TileProps } from '../../entities/shared/index.ts'

type Fixture = ReturnType<typeof catalogExample>
type BoundEntity = {
  tile: (props: TileInputs<DetailAction>) => ReactElement
  detail: (props: DetailInputs<DetailAction>) => ReactElement
}

/** Contrato que comparte la vista de Luz y Clima para renderizar una muestra. */
export type DetailAdapter = {
  metadata: EntityMetadata
  fixture: (state: string) => Fixture
  bind: (entity: Device, offline: boolean, card: DeviceCard) => BoundEntity | null
}

/** Vincula la tarjeta y su detalle al mismo estado normalizado. Si el estado no es válido, bind devuelve null. */
export function createDetailAdapter<State, Action extends DetailAction>({ metadata, fixture, normalizeState, Tile, Detail }: {
  metadata: EntityMetadata
  fixture: (state: string) => Fixture
  normalizeState: (entity: Device, offline: boolean, card: DeviceCard) => State | undefined
  Tile: ComponentType<TileProps<State, Action>>
  Detail: ComponentType<DetailProps<State, Action>>
}): DetailAdapter {
  return {
    metadata,
    fixture,
    bind(entity, offline, card) {
      const state = normalizeState(entity, offline, card)
      if (state === undefined) return null
      return {
        tile: (props) => createElement(Tile, { ...props, state }),
        detail: (props) => createElement(Detail, { ...props, state }),
      }
    },
  }
}
