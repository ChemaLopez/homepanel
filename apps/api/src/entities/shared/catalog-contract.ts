import type { Component, CardProps, CatalogItem, DetailAction, LightDetailTab, roomAppearance } from './panel-contract.ts'
import type { MouseEventHandler } from 'react'

const grid = { columns: { min: 1, max: 8 }, rows: { min: 1, max: 4 } } as const
export const tileSizes = { home: grid, rooms: grid, automatic: ['compacta', 'vertical', 'completa'] } as const

type GridSizes = Record<'columns' | 'rows', { min: number; max: number }>

export type EntityMetadata = {
  id: CatalogItem['id']
  kind: CatalogItem['kind']
  domain: string
  sizes: { home: GridSizes | null; rooms: GridSizes; automatic: typeof tileSizes.automatic }
  canAdd: boolean
}

export type Bounds = CardProps['bounds']
export type RoomAppearance = ReturnType<typeof roomAppearance>
export type TilePlacement = { surface: 'home'; config: Component; bounds: Bounds } | {
  surface: 'room'
  appearance: RoomAppearance
  name: string
  reading: string
  canToggle: boolean
  hasDetail: boolean
}

type TileOpening = { label: string; onClick: MouseEventHandler<HTMLButtonElement> }
export type TileInputs<Action extends DetailAction = never> = TilePlacement & {
  images: Record<string, string>
  open?: TileOpening
  onAction?: (action: Action) => void
}
export type TileProps<State, Action extends DetailAction = never> = TileInputs<Action> & { state: State }

export type DetailInputs<Action extends DetailAction> = {
  images: Record<string, string>
  initialTab?: LightDetailTab
  onClose: () => void
  onAction: (action: Action) => void
}
export type DetailProps<State, Action extends DetailAction> = DetailInputs<Action> & { state: State }
