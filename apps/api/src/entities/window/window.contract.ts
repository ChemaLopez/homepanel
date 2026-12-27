import { tileSizes, type EntityMetadata } from '../shared/catalog-contract.ts'
import { component } from '../shared/panel-contract.ts'

export const WindowConfigSchema = component.extend({ type: component.shape.type.extract(['binary_sensor']) })

export const WindowMetadata = {
  id: 'ventana',
  kind: 'binary_sensor',
  domain: 'binary_sensor',
  sizes: { ...tileSizes, home: null },
  canAdd: false,
} as const satisfies EntityMetadata
