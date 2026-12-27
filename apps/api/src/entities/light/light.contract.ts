import { component, type LightControl, type LightDetailAction, type RGB } from '../shared/panel-contract.ts'
import { tileSizes, type EntityMetadata } from '../shared/catalog-contract.ts'

export const LightConfigSchema = component.extend({ type: component.shape.type.extract(['light-card']) })

export const LightMetadata = {
  id: 'luz',
  kind: 'light-card',
  domain: 'light',
  sizes: tileSizes,
  canAdd: true,
} as const satisfies EntityMetadata

export type LightState = {
  title: string
  status: 'ready' | 'unavailable' | 'offline'
  on: boolean
  reading: string
  brightness: number | null | undefined
  color: RGB
  kelvin: number
  minKelvin: number
  maxKelvin: number
  effect: string
  effects: readonly string[]
  capabilities: readonly LightControl[]
}

export type LightAction = LightDetailAction
