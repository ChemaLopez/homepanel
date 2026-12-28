import { available, type Device, type DeviceCard } from '../shared/panel-contract.ts'
import type { PrinterState } from './printer.contract.ts'

/** Presenta las muestras de la impresora sin alterar sus fuentes ni su contrato portable. */
export function normalizePrinterState(entity: Device, offline: boolean, card: DeviceCard): PrinterState {
  const hasStatus = !offline && available(entity.state)
  const ink = (['black', 'color'] as const).flatMap((id) => {
    const sample = card.sources.find(({ entity }) => entity.metric === id)?.entity
    if (sample?.unit !== '%') return []
    const value = hasStatus && available(sample.state) ? Number(sample.state) : NaN
    const level = Number.isFinite(value) && value >= 0 && value <= 100 ? value : undefined
    return [{ id, label: sample.name, level }]
  })
  const status = offline ? 'offline' : entity.state === 'idle' ? 'connected'
    : entity.state === 'printing' || entity.state === 'stopped' ? entity.state : 'unavailable'
  return { title: card.name, status, ink }
}
