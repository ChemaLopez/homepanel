import { ReadingTile, panelFonts, roomReadingFace } from './cards.ts'
import { colors, type roomAppearance } from '@homepanel/schema'
import { cardIcons, cardLabels, hasDetail, readingValue, summary, type DeviceCard } from '@homepanel/schema/domain/card.ts'
import { available } from '@homepanel/schema/domain/device.ts'
import { climateLabel } from '@homepanel/schema/domain/climate.ts'

type RoomState = { power?: boolean; on?: boolean; value?: string; caption?: string; readings?: string[] }

export function RoomCard({ card, style, shift = 0, offline, state, images, onToggle }: {
  card: DeviceCard
  style: ReturnType<typeof roomAppearance>
  shift?: number
  offline: boolean
  state?: RoomState
  images: Record<string, string>
  onToggle?: () => void
}) {
  const { bounds, background, accent, ink, illustrated, picture, panels } = style
  const { width, height } = bounds
  const windowContact = picture === 'hero_window'
  // La ventana usa la composición ilustrada. La 7B dibuja ese caso desde su estilo de contacto.
  const face = style.face ?? (windowContact ? roomReadingFace(width, height, true) : null)
  if (!face) return null
  if (panels.length) return panels.map((p, index) => <ReadingTile key={p.reading.entity.id + p.reading.kind}
    bounds={{ ...p.bounds, left: bounds.left + p.bounds.left + shift, top: bounds.top + p.bounds.top }}
    label={p.title} background={p.background} radius={20} accent={colors.ink}
    columns={4} colors={colors} images={images} iconSize={p.iconSize}
    value={state?.readings?.[index] ?? (offline ? 'Sin conexión' : readingValue(p.reading))}
    face={{ picture: p.picture, left: p.left, textWidth: p.textWidth, titleY: p.titleY,
      valueY: p.valueY, titleColor: colors.label, valueColor: colors.ink, digits: true,
      iconX: p.iconX, iconY: p.iconY }} />)
  const device = card.controls.length === 1 ? card.controls[0] : undefined
  const powered = state?.power ?? (!offline && !face.compact && device?.domain === 'light' && available(device.state))
  const on = state?.on ?? device?.state === 'on'
  const value = state?.value ?? (offline ? 'Sin conexión' : summary(card))
  const big = !face.compact && /^[\d.,\- °CF%]+$/.test(value)
  const inactive = value === 'No disponible' || value === 'Sin conexión'
  const caption = state?.caption ?? (device?.domain === 'climate' && !offline && available(device.state)
    ? climateLabel(device.hvac_action || device.state!) : cardLabels[card.kind])
  const right = powered && !illustrated ? 144 : face.right
  const textWidth = face.compact ? width - (powered ? 128 : 20) : width - face.titleX - right
  const powerStyle = { left: face.powerX, top: face.powerY, width: 100, height: 56 }
  const powerImage = images[on ? 'power_on' : 'power_off']
  return <div className="room-reading-card" style={{
    ...bounds, left: bounds.left + shift, background, color: ink,
  }}>
    {(!powered || width >= 220) && <span style={{
      left: face.titleX, top: powered && face.compact ? Math.floor((height - 32) / 2) : face.titleY,
      width: textWidth, fontSize: panelFonts.body,
    }}>{card.name}</span>}
    {!face.compact && (picture ? <img alt="" src={images[picture]}
      style={{ left: face.iconX, top: face.iconY }} />
      : <span style={{ left: 22, top: face.iconY, color: accent, fontSize: panelFonts.value }}>
        {cardIcons[card.kind]}
      </span>)}
    {(!powered || !face.compact) && <span style={{
      left: face.readingX, top: face.readingY - (big ? 6 : 0),
      width: face.compact ? width - 20 : width - right - 28, color: accent,
      fontSize: face.compact || (inactive && width < 360) ? panelFonts.body : big ? panelFonts.digits : panelFonts.value,
    }}>{value}</span>}
    {!face.compact && height > 200 && hasDetail(card) && <span style={{
      left: face.readingX, top: face.statusY, width: width - right - 28, fontSize: panelFonts.body,
    }}>{caption + '   ·   Detalle >'}</span>}
    {powered && (onToggle
      ? <button type="button" className="room-card-power" role="switch" aria-label={'Encendido de ' + card.name}
          aria-checked={on} onClick={onToggle} style={powerStyle}><img alt="" src={powerImage} /></button>
      : <img alt="" src={powerImage} style={powerStyle} />)}
  </div>
}
