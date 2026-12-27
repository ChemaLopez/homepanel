import { catalogCard } from '@homepanel/design-system'
import { homeFrame, readingCardProps, source, type Component, type PanelDocument } from '@homepanel/schema'
import { available, displayed } from '@homepanel/schema/domain/device.ts'
import { climateLabel } from '@homepanel/schema/domain/climate.ts'

import { panelImages } from './panelImages'

export function readingValue(tile: Component, doc: PanelDocument, offline: boolean) {
  const binding = source(tile)
  const entity = doc.selection.devices.find((d) => d.id === binding?.entityId)
  if (!entity) return ''
  if (offline) return 'Sin conexión'
  if (!available(entity.state)) return 'No disponible'
  if (binding?.attribute === 'brightness' && entity.domain === 'light')
    return entity.brightness == null ? '--' : Math.round(entity.brightness * 100 / 255) + ' %'
  if (entity.domain === 'climate') {
    const attribute = binding?.attribute
    if (attribute === 'current_temperature' || attribute === 'current_humidity') {
      const reading = entity[attribute]
      return reading == null ? 'No disponible' : reading + ' ' + (attribute === 'current_humidity' ? '%' : entity.unit ?? '')
    }
    const action = entity.hvac_action
    return climateLabel(action && action !== 'None' ? action : entity.state!)
  }
  if (entity.domain === 'light' && !tile.properties.showBrightness)
    return entity.state === 'on' ? 'Encendido' : 'Apagado'
  return displayed(entity)
}

export function ReadingPreview({ tile, doc, offline, page = doc.homePage, shift = 0, value, origin }: {
  tile: Component
  doc: PanelDocument
  offline: boolean
  page?: string
  shift?: number
  value?: string
  origin?: { left: number; top: number }
}) {
  const Card = catalogCard(tile.type)
  const props = readingCardProps(tile, homeFrame(doc, page))
  return Card && <Card {...props} bounds={{ ...props.bounds, left: props.bounds.left + shift, ...origin }}
    value={value ?? readingValue(tile, doc, offline)} images={panelImages} />
}
