import { tileSizes, type EntityMetadata } from '../shared/catalog-contract.ts'
import { component } from '../shared/panel-contract.ts'

export const TemperatureConfigSchema = component.extend({ type: component.shape.type.extract(['temperature']) })

export const TemperatureMetadata = {
  id: 'temperatura',
  kind: 'temperature',
  domain: 'sensor',
  sizes: tileSizes,
  canAdd: true,
} as const satisfies EntityMetadata
