import { cardLabels, hasDetail, summary, type DeviceCard } from '@homepanel/schema/domain/card.ts'
import type { roomAppearance } from '@homepanel/schema'
import { ClimateTile, normalizeClimateState } from '../entities/climate/index.ts'
import { LightTile, normalizeLightState } from '../entities/light/index.ts'
import { EntityTile, RoomReadings } from '../entities/shared/index.ts'
import { panelImages } from './panelImages'

export function RoomReadingPreview({ card, style, shift, offline }: {
  card: DeviceCard
  style: ReturnType<typeof roomAppearance>
  shift: number
  offline: boolean
}) {
  if (!style.face) return null
  const appearance = { ...style, bounds: { ...style.bounds, left: style.bounds.left + shift } }
  if (appearance.panels.length) return <RoomReadings appearance={appearance} images={panelImages} offline={offline} />

  const device = card.controls.length === 1 ? card.controls[0] : undefined
  const props = {
    appearance, images: panelImages, name: card.name, reading: offline ? 'Sin conexión' : summary(card),
    hasDetail: hasDetail(card), canToggle: !!device,
  }
  if (device && card.kind === 'light') {
    const state = normalizeLightState(device, offline)
    if (state) return <LightTile {...props} state={state} />
  }
  if (device && card.kind === 'climate') {
    const state = normalizeClimateState(device, offline, card)
    if (state) return <ClimateTile {...props} state={state} />
  }
  return <EntityTile appearance={appearance} name={card.name} images={panelImages} value={props.reading}
    caption={props.hasDetail ? cardLabels[card.kind] : undefined} />
}
