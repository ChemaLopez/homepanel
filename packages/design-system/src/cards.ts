import { createElement, type CSSProperties } from 'react'
import { isReadingCard, panelFonts, readingLayout, type CardProps as LayoutProps, type TileProps as TileLayout } from '@homepanel/schema/reading-layout'

type ReadingVisuals = { value?: string; images?: Record<string, string>; iconSize?: number }
export type CardProps = LayoutProps & ReadingVisuals
type TileProps = TileLayout & ReadingVisuals

// Esta primitiva recibe la disposición final. EditableTile consume sus mismas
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

export { climateDetail, lightDetail, lightPresets } from '@homepanel/schema/detail-layout'
export { roomReadingFace } from '@homepanel/schema/room-card'
export { panelFonts, isReadingCard, readingLayout, ReadingTile }
