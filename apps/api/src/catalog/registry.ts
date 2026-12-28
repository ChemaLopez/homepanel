import { createElement, type ComponentType, type ReactElement } from 'react'
import type { catalogExample, DetailAction, DetailInputs, DetailProps, Device, DeviceCard,
  EntityMetadata, TileInputs, TileProps } from '../entities/shared/index.ts'

type Fixture = ReturnType<typeof catalogExample>
type BoundEntity = {
  tile: (props: TileInputs<DetailAction>) => ReactElement
  detail: ((props: DetailInputs<DetailAction>) => ReactElement) | null
}

export type RegisteredDetail = {
  metadata: EntityMetadata
  fixture: (state: string) => Fixture
  hasDetail: boolean
  bind: (entity: Device, offline: boolean, card: DeviceCard) => BoundEntity | null
}

export function registerDetail<State, Action extends DetailAction>({ metadata, fixture, normalizeState, Tile, Detail }: {
  metadata: EntityMetadata
  fixture: (state: string) => Fixture
  normalizeState: (entity: Device, offline: boolean, card: DeviceCard) => State | undefined
  Tile: ComponentType<TileProps<State, Action>>
  Detail: ComponentType<DetailProps<State, Action>> | null
}): RegisteredDetail {
  return {
    metadata,
    fixture,
    hasDetail: Detail !== null,
    bind(entity, offline, card) {
      const state = normalizeState(entity, offline, card)
      if (state === undefined) return null
      return {
        tile: (props) => createElement(Tile, { ...props, state }),
        detail: Detail && ((props) => createElement(Detail, { ...props, state })),
      }
    },
  }
}
