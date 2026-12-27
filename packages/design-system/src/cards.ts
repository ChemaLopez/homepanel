import { createElement, type CSSProperties } from 'react'

type Bounds = { left: number; top: number; width: number; height: number }
type Palette = Record<'temperature' | 'humidity' | 'ink' | 'label' | 'secondary' | 'surface' | 'tile', string>
export type CardProps = {
  bounds: Bounds
  label: string
  columns: number
  accent: string
  colors: Palette
  value?: string
  images?: Record<string, string>
  iconSize?: number
}
type Face = {
  picture: string
  iconX: number
  iconY: number
  left: number
  textWidth: number
  titleY: number
  titleColor: string
  valueY: number
  valueColor: string
  digits: boolean
}
type TileProps = CardProps & { background: string; radius: number; face: Face | null }

export const panelFonts = { body: 26, value: 33, digits: 55 } as const

// Esta primitiva recibe la disposición final. StudioTile consume sus mismas
// coordenadas en la 7B y actualiza la lectura mediante la suscripción del panel.
function ReadingTile({ bounds, label, value, accent, background, radius, face, images, iconSize }: TileProps) {
  const box: CSSProperties = {
    position: 'absolute', ...bounds, background, borderRadius: radius, overflow: 'hidden',
    fontFamily: 'Panel, sans-serif', fontWeight: 400, letterSpacing: 0,
  }
  const clipped: CSSProperties = {
    position: 'absolute', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
  }
  if (!face) return createElement('div', {
    style: { ...box, display: 'grid', alignContent: 'center', textAlign: 'center', color: accent,
      padding: '4px 5px', fontSize: panelFonts.value, lineHeight: 1.15, whiteSpace: 'pre-line' },
  }, [label, value].filter(Boolean).join('\n'))

  const big = face.digits && !!value && /^[\d.,\- °CF%]+$/.test(value)
  const small = face.textWidth < 220 && (value === 'Sin conexión' || value === 'No disponible')
  return createElement('div', { style: box },
    createElement('img', { alt: '', src: images?.[face.picture],
      style: { position: 'absolute', left: face.iconX, top: face.iconY, width: iconSize, height: iconSize } }),
    createElement('div', { style: { ...clipped, left: face.left, width: face.textWidth,
      top: face.titleY, color: face.titleColor, fontSize: panelFonts.body, lineHeight: '32px' } }, label),
    createElement('div', { style: { ...clipped, left: face.left, width: face.textWidth,
      top: face.valueY, color: face.valueColor, fontSize: small ? panelFonts.body : big ? panelFonts.digits : panelFonts.value,
      lineHeight: small ? '32px' : big ? '66px' : '40px' } }, value),
  )
}

const readingCards = {
  'light-card': { icon: 'bulb', largeDigits: true },
  temperature: { icon: 'sun', largeDigits: true, tone: 'temperature' },
  humidity: { icon: 'drop', largeDigits: false, tone: 'humidity' },
  climate: { icon: 'air', largeDigits: true },
} as const

export function isReadingCard(kind: string): kind is keyof typeof readingCards {
  return Object.hasOwn(readingCards, kind)
}

export function readingLayout(kind: keyof typeof readingCards, props: CardProps): TileProps {
  const definition = readingCards[kind]
  const { icon, largeDigits } = definition
  const heroColor = 'tone' in definition ? props.colors[definition.tone] : undefined
  const { width, height } = props.bounds
  const hero = heroColor && width >= 472 && height >= 220
  const large = height >= 220
  const inset = hero ? 30 : large ? 24 : 16
  const left = large ? inset : 68
  const compact = props.columns < 2
  return {
    ...props,
    radius: compact ? 12 : 20,
    background: compact ? props.colors.surface : hero && heroColor ? heroColor : props.colors.tile,
    face: compact ? null : {
      picture: hero ? 'hero_' + icon : icon,
      iconX: hero ? width - 172 : inset,
      iconY: hero ? 38 : large ? 22 : Math.round((height - 36) / 2),
      left, textWidth: width - left - inset - (hero ? 152 : 0),
      titleY: hero ? 43 : large ? 83 : 15, titleColor: hero ? props.colors.label : props.colors.secondary,
      valueY: hero ? 92 : large ? 133 : 51, valueColor: hero ? props.colors.ink : props.accent,
      digits: !!hero || (large && largeDigits),
    },
  }
}

export function LightCard(props: CardProps) {
  return createElement(ReadingTile, readingLayout('light-card', props))
}
export function TemperatureCard(props: CardProps) {
  return createElement(ReadingTile, readingLayout('temperature', props))
}
export function HumidityCard(props: CardProps) {
  return createElement(ReadingTile, readingLayout('humidity', props))
}
export function ClimateCard(props: CardProps) {
  return createElement(ReadingTile, readingLayout('climate', props))
}

const cards = { 'light-card': LightCard, temperature: TemperatureCard, humidity: HumidityCard, climate: ClimateCard }
export function catalogCard(kind: string) {
  return isReadingCard(kind) ? cards[kind] : undefined
}

export { climateDetail, lightDetail, lightPresets } from './detail-layout.ts'
export { roomReadingFace } from './room-card.ts'
export { ReadingTile }
