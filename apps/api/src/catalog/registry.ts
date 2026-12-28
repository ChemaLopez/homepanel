import { createElement, type ComponentType, type ReactElement } from 'react'
import * as climate from '../entities/climate/index.ts'
import * as humidity from '../entities/humidity/index.ts'
import * as light from '../entities/light/index.ts'
import * as printer from '../entities/printer/index.ts'
import * as router from '../entities/router/index.ts'
import * as temperature from '../entities/temperature/index.ts'
import type { catalogExample, CatalogItem, DetailAction, DetailInputs, DetailProps, Device, DeviceCard,
  EntityMetadata, RouterLive, TileInputs, TileProps } from '../entities/shared/index.ts'

type Fixture = ReturnType<typeof catalogExample>
type RegisteredEntityId = Exclude<CatalogItem['id'], 'ventana'>
type BoundEntity = {
  tile: (props: TileInputs<DetailAction>) => ReactElement
  detail: ((props: DetailInputs<DetailAction>) => ReactElement) | null
}
type RegisteredEntity = {
  metadata: EntityMetadata
  fixture: (state: string) => Fixture
  hasDetail: boolean
  bind: (entity: Device, offline: boolean, card: DeviceCard) => BoundEntity | null
}

function register<State, Action extends DetailAction>({ metadata, fixture, normalizeState, Tile, Detail }: {
  metadata: EntityMetadata
  fixture: (state: string) => Fixture
  normalizeState: (entity: Device, offline: boolean, card: DeviceCard) => State | undefined
  Tile: ComponentType<TileProps<State, Action>>
  Detail: ComponentType<DetailProps<State, Action>> | null
}) {
  function bindState(state: State): BoundEntity {
    return {
      tile: (props) => createElement(Tile, { ...props, state }),
      detail: Detail && ((props) => createElement(Detail, { ...props, state })),
    }
  }
  return {
    metadata,
    fixture,
    bindState,
    hasDetail: Detail !== null,
    bind(entity: Device, offline: boolean, card: DeviceCard) {
      const state = normalizeState(entity, offline, card)
      if (state === undefined) return null
      return bindState(state)
    },
  }
}

const entities = {
  [light.LightMetadata.id]: register({ metadata: light.LightMetadata, fixture: light.LightFixture,
    normalizeState: light.normalizeLightState, Tile: light.LightTile, Detail: light.LightDetail }),
  [climate.ClimateMetadata.id]: register({ metadata: climate.ClimateMetadata, fixture: climate.ClimateFixture,
    normalizeState: climate.normalizeClimateState, Tile: climate.ClimateTile, Detail: climate.ClimateDetail }),
  [temperature.TemperatureMetadata.id]: register({ metadata: temperature.TemperatureMetadata,
    fixture: temperature.TemperatureFixture, normalizeState: temperature.normalizeTemperatureState,
    Tile: temperature.TemperatureTile, Detail: temperature.TemperatureDetail }),
  [humidity.HumidityMetadata.id]: register({ metadata: humidity.HumidityMetadata, fixture: humidity.HumidityFixture,
    normalizeState: humidity.normalizeHumidityState, Tile: humidity.HumidityTile, Detail: humidity.HumidityDetail }),
  [router.RouterMetadata.id]: register({ metadata: router.RouterMetadata, fixture: router.RouterFixture,
    normalizeState: router.normalizeRouterState, Tile: router.RouterTile, Detail: router.RouterDetail }),
  [printer.PrinterMetadata.id]: register({ metadata: printer.PrinterMetadata, fixture: printer.PrinterFixture,
    normalizeState: printer.normalizePrinterState, Tile: printer.PrinterTile, Detail: printer.PrinterDetail }),
} satisfies Record<RegisteredEntityId, RegisteredEntity>

export function getCatalogEntity(id: RegisteredEntityId) {
  return entities[id]
}

export function getLiveRouterView(snapshot: RouterLive) {
  return entities.router.bindState(router.liveRouterState(snapshot))
}
