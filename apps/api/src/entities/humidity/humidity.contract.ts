import { tileSizes, type EntityMetadata } from '../shared/catalog-contract.ts'
import { component } from '../shared/panel-contract.ts'

export const HumidityConfigSchema = component.extend({ type: component.shape.type.extract(['humidity']) })

export const HumidityMetadata = {
  id: 'humedad',
  kind: 'humidity',
  domain: 'sensor',
  sizes: tileSizes,
  canAdd: true,
} as const satisfies EntityMetadata
