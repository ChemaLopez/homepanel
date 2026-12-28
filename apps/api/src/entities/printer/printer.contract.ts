import { tileSizes, type EntityMetadata } from '../shared/catalog-contract.ts'
import { component } from '../shared/panel-contract.ts'

export const PrinterConfigSchema = component.extend({ type: component.shape.type.extract(['printer']) })

export const PrinterMetadata = {
  id: 'impresora',
  kind: 'printer',
  domain: 'sensor',
  sizes: tileSizes,
  canAdd: false,
} as const satisfies EntityMetadata

export const printerStatusLabels = {
  connected: 'Conectada',
  printing: 'Imprimiendo',
  stopped: 'Detenida',
  unavailable: 'No disponible',
  offline: 'Sin conexión',
} as const

// Umbral visual de tinta baja utilizado por la tarjeta del panel 7B.
export const printerLowInk = 10

export type PrinterInk = {
  id: 'black' | 'color'
  label: string
  level: number | undefined
}

export type PrinterState = {
  title: string
  status: keyof typeof printerStatusLabels
  ink: PrinterInk[]
}
