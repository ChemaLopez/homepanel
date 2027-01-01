import { ReadingTile } from '../entities/shared/index.ts'
import { lightBindingValue } from '../entities/light/index.ts'
import { climateBindingValue } from '../entities/climate/index.ts'
import type { TileProps as ReadingLayout } from '@homepanel/schema/reading-layout'
import { source, type Component, type PanelDocument } from '@homepanel/schema'
import { available, displayed } from '@homepanel/schema/domain/device.ts'

import { panelImages } from './panelImages'

function readingValue(tile: Component, doc: PanelDocument, offline: boolean) {
  const binding = source(tile)
  const entity = doc.selection.devices.find((d) => d.id === binding?.entityId)
  if (!entity) return ''
  if (offline) return 'Sin conexión'
  if (!available(entity.state)) return 'No disponible'
  if (entity.domain === 'light') return lightBindingValue(entity, binding?.attribute, tile.properties.showBrightness)
  if (entity.domain === 'climate') return climateBindingValue(entity, binding?.attribute)
  return displayed(entity)
}

export function ReadingPreview({ tile, layout, doc, offline, shift }: {
  tile: Component
  layout: ReadingLayout
  doc: PanelDocument
  offline: boolean
  shift: number
}) {
  return <ReadingTile {...layout} bounds={{ ...layout.bounds, left: layout.bounds.left + shift }}
    value={readingValue(tile, doc, offline)} images={panelImages} />
}
