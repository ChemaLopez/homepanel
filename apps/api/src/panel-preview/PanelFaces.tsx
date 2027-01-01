import { appearance, homeFrame, pageFrame, readingCardProps, roomAppearance, roomLayout, type Component, type PanelDocument } from '@homepanel/schema'
import { cards } from '@homepanel/schema/domain/card.ts'
import { rooms } from '@homepanel/schema/domain/room.ts'
import type { PanelConfig } from '@homepanel/schema/domain/panel.ts'
import { isReadingCard, readingLayout } from '@homepanel/schema/reading-layout'
import { ReadingPreview } from './ReadingPreview'
import { RoomReadingPreview } from './RoomReadingPreview'
import './panel-preview.css'

export function PanelFaces({ doc, config, page = doc.homePage, tab = 0, roomSlots, offline, shift = 0 }: {
  doc: PanelDocument
  config: PanelConfig
  page?: string
  tab?: number
  roomSlots?: number
  offline?: boolean
  shift?: number
}) {
  if (tab === 1) {
    const groups = rooms(cards(config))
    const layouts = groups.flatMap((room) => {
      const placements = roomLayout(room.devices.map((card) => card.preferences.roomSize), roomSlots)
      return room.devices.map((card, index) => {
        const placement = placements[index]!
        return { card, placement, style: roomAppearance(card, index % 4, placement.count, placement.bounds) }
      })
    })
    return <div className="react-panel-faces">{layouts.map(({ card, placement, style }) => <RoomReadingPreview key={card.id} card={card} style={style} shift={shift + placement.page * pageFrame().stride} offline={!!offline} />)}</div>
  }
  const current = doc.pages.find((entry) => entry.id === page)
  if (!current) return null
  const frame = homeFrame(doc, page)
  return <div className="react-panel-faces">{current.components.map((tile) => {
    if (isReadingCard(tile.type)) {
      const layout = readingLayout(tile.type, readingCardProps(tile, frame))
      return <ReadingPreview key={tile.id} tile={tile} doc={doc} layout={layout} offline={!!offline} shift={shift} />
    }
    return <GenericFace key={tile.id} tile={tile} frame={frame} shift={shift} />
  })}</div>
}

function GenericFace({ tile, frame, shift }: { tile: Component; frame: ReturnType<typeof homeFrame>; shift: number }) {
  const face = appearance(tile, frame)
  return <div className="react-generic-face" aria-label={face.label} style={{ ...face.bounds, left: face.bounds.left + shift, borderRadius: face.radius, background: face.background }}>
    <strong>{face.label}</strong>
    {tile.properties.target && <span>{tile.properties.target}</span>}
  </div>
}
