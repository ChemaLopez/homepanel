import { tileSizes, type EntityMetadata } from '../shared/catalog-contract.ts'
import { component, type ClimateDetailAction } from '../shared/panel-contract.ts'
import type { ReadingState } from '../shared/reading-state.ts'

export const ClimateConfigSchema = component.extend({ type: component.shape.type.extract(['climate']) })

export const ClimateMetadata = {
  id: 'clima',
  kind: 'climate',
  domain: 'climate',
  sizes: tileSizes,
  canAdd: true,
} as const satisfies EntityMetadata

export type ClimateState = ReadingState & {
  title: string
  mode: string
  action: string | null | undefined
  fan: string | null | undefined
  modes: readonly string[]
  fans: readonly string[]
  min: number
  max: number
  step: number
  temperature: number | null | undefined
  currentTemperature: number | null | undefined
  currentHumidity: number | null | undefined
  ambient: string
  unit: string
  canAdjust: boolean
}

export type ClimateAction = ClimateDetailAction
