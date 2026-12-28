import { tileSizes, type EntityMetadata } from '../shared/catalog-contract.ts'
import { component, type RouterDisabledCounts } from '../shared/panel-contract.ts'

export const RouterConfigSchema = component.extend({ type: component.shape.type.extract(['router']) })

export const RouterMetadata = {
  id: 'router',
  kind: 'router',
  domain: 'binary_sensor',
  sizes: tileSizes,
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

export const routerDiagnosticLabels = {
  totals: 'Totales de datos y paquetes',
  packetRates: 'Tasas de paquetes',
  uncorrectedRates: 'Tasas sin ajuste de desbordamiento',
  network: 'Estado WAN alternativo y mapeos IPv4',
  other: 'Otras lecturas',
} as const satisfies Record<keyof RouterDisabledCounts, string>
