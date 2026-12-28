import type { Bounds, RoomAppearance, TileProps } from './catalog-contract.ts'
import { colors, panelFonts, readingCardProps, readingLayout, readingValue, type Component, type ReadingLayout } from './panel-contract.ts'
import tokens from './tokens.module.css'
import styles from './tiles.module.css'

type Images = Record<string, string>
const numeric = /^[\d.,\- °CF%]+$/
const inactive = (value: string) => value === 'Sin conexión' || value === 'No disponible'

export function TileOpen(open: NonNullable<TileProps<unknown>['open']>) {
  return <button className={`${tokens.theme} ${styles.open}`} type="button" aria-label={open.label} onClick={open.onClick} />
}

export function HomeTile({ kind, config, bounds, value, images }: {
  kind: Parameters<typeof readingLayout>[0]
  config: Component
  bounds: Bounds
  value: string
  images: Images
}) {
  return <ReadingFace {...readingLayout(kind, { ...readingCardProps(config), bounds })} value={value} images={images} />
}

function ReadingFace({ bounds, label, face, background, radius, accent, value, images, iconSize }:
  Pick<ReadingLayout, 'bounds' | 'label' | 'face' | 'background' | 'radius' | 'accent'> & {
    value: string
    images: Images
    iconSize?: number
  }) {
  const box = { ...bounds, background, borderRadius: radius }
  if (!face) return <div className={`${tokens.theme} ${styles.home} ${styles.compact}`} style={{ ...box, color: accent, fontSize: panelFonts.value }}>
    {[label, value].filter(Boolean).join('\n')}
  </div>

  const big = face.digits && numeric.test(value)
  const small = face.textWidth < 220 && inactive(value)
  return <div className={`${tokens.theme} ${styles.home}`} style={box}>
    <img alt="" src={images[face.picture]} style={{ left: face.iconX, top: face.iconY, width: iconSize, height: iconSize }} />
    <div className={styles.clipped} style={{ left: face.left, width: face.textWidth, top: face.titleY,
      color: face.titleColor, fontSize: panelFonts.body, lineHeight: '32px' }}>{label}</div>
    <div className={styles.clipped} style={{ left: face.left, width: face.textWidth, top: face.valueY,
      color: face.valueColor, fontSize: small ? panelFonts.body : big ? panelFonts.digits : panelFonts.value,
      lineHeight: small ? '32px' : big ? '66px' : '40px' }}>{value}</div>
  </div>
}

export function RoomTile({ appearance, name, value, caption, power, images }: {
  appearance: RoomAppearance
  name: string
  value: string
  caption?: string
  power?: { on: boolean; toggle?: () => void }
  images: Images
}) {
  const { bounds, background, accent, ink, picture, illustrated, face } = appearance
  if (!face) return null

  const { width, height } = bounds
  const temperature = picture === 'hero_sun'
  const compactTemperature = temperature && face.compact
  const big = !face.compact && numeric.test(value)
  const right = power && !illustrated ? 144 : face.right
  const textWidth = face.compact && !compactTemperature ? width - 20 : width - face.titleX - right
  const powerStyle = { left: face.powerX, top: face.powerY, width: 100, height: 56 }
  const powerImage = images[power?.on ? 'power_on' : 'power_off']

  return <div className={`${tokens.theme} ${styles.room}`} style={{ ...bounds, background, color: ink }}>
    <span style={{ left: face.titleX, top: face.titleY, width: textWidth, fontSize: panelFonts.body }}>{name}</span>
    {(!face.compact || compactTemperature) && <img alt="" src={picture && images[picture]} style={{ left: face.iconX, top: face.iconY }} />}
    <span style={{ left: face.readingX, top: face.readingY - (big ? 6 : 0),
      width: face.compact && !compactTemperature ? width - 20 : width - right - 28, color: accent,
      fontSize: face.compact || (inactive(value) && width < 360) ? panelFonts.body : big ? panelFonts.digits : panelFonts.value }}>{value}</span>
    {!face.compact && height > 200 && caption && <span style={{ left: face.readingX, top: face.statusY,
      width: width - right - 28, fontSize: panelFonts.body }}>{caption + '   ·   Detalle >'}</span>}
    {power && (power.toggle
      ? <button type="button" className={styles.roomPower} role="switch" aria-label={'Encendido de ' + name}
          aria-checked={power.on} onClick={power.toggle} style={powerStyle}><img alt="" src={powerImage} /></button>
      : <img alt="" src={powerImage} style={powerStyle} />)}
  </div>
}

/** Dibuja las lecturas que comparten una plaza del panel. */
export function RoomReadings({ appearance, images }: { appearance: RoomAppearance; images: Images }) {
  const { bounds, panels } = appearance
  return panels.map((panel) => <ReadingFace key={panel.reading.entity.id + panel.reading.kind}
    bounds={{ ...panel.bounds, left: bounds.left + panel.bounds.left, top: bounds.top + panel.bounds.top }}
    label={panel.title} background={panel.background} radius={20} accent={colors.ink}
    images={images} iconSize={panel.iconSize} value={readingValue(panel.reading)}
    face={{ picture: panel.picture, left: panel.left, textWidth: panel.textWidth, titleY: panel.titleY,
      valueY: panel.valueY, titleColor: colors.label, valueColor: colors.ink, digits: true,
      iconX: panel.iconX, iconY: panel.iconY }} />)
}
