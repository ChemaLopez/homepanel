import { tileSizes, type EntityMetadata } from '../shared/catalog-contract.ts'
import { component, type RouterDisabledCounts } from '../shared/panel-contract.ts'

export const RouterConfigSchema = component.extend({ type: component.shape.type.extract(['router']) })

const routerGrid = {
  columns: { ...tileSizes.home.columns, min: 2 },
  rows: { ...tileSizes.home.rows, min: 2 },
} as const

export const RouterMetadata = {
  id: 'router',
  kind: 'router',
  domain: 'binary_sensor',
  sizes: { ...tileSizes, home: routerGrid, rooms: routerGrid },
  canAdd: false,
} as const satisfies EntityMetadata

export const routerStatusLabels = {
  connected: 'Conectado',
  'wan-down': 'WAN caída',
  unavailable: 'No disponible',
  offline: 'Sin conexión',
} as const

export type RouterReading = { value: string; unit?: string }
export type RouterState = {
  title: string
  source: 'example' | 'live'
  status: keyof typeof routerStatusLabels
  down?: RouterReading | undefined
  up?: RouterReading | undefined
  externalIp?: string | undefined
  disabled?: RouterDisabledCounts | undefined
}
