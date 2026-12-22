import type { DeviceCard } from './domain/card.ts'
import { definitions, type Component, type Kind } from './components.ts'
import { pixels } from './layout.ts'

export const panelFonts = { body: 26, value: 33, digits: 55 } as const

const symbols: Partial<Record<Kind, string>> = {
  'light-card': 'bulb',
  climate: 'air',
  cover: 'blinds',
  fan: 'fan',
  humidity: 'drop',
  temperature: 'sun',
  todo: 'list',
}

// Coordenadas locales al botón. LVGL y React usan los mismos rectángulos y fuentes.
export function appearance(c: Component) {
  const { title, icon, variant, roomIcon, accentColor } = c.properties
  const label = c.type === 'icon' ? icon : title || definitions[c.type][0]
  const bounds = pixels(c.layout)
  const { width, height } = bounds
  if (c.type === 'icon' || !variant || variant === 'classic' || c.layout.columns < 2)
    return { label, bounds, background: '#192A40', radius: 12, face: null }

  const minimal = variant === 'minimal'
  const room = c.type === 'room'
  const hero =
    minimal && width >= 504 && height >= 220 && (c.type === 'temperature' || c.type === 'humidity')
  const large = height >= 220
  const art = room ? roomIcon : symbols[c.type]
  const picture = hero ? 'hero_' + art : art
  const single = !definitions[c.type][1] && c.type !== 'clock'
  const inset = hero ? 30 : large ? 24 : 16
  const left = large || !picture ? inset : 68
  const textWidth = width - left - inset - (hero ? 152 : 0)
  const background = hero
    ? c.type === 'temperature'
      ? '#FFE0B2'
      : '#B5EFE3'
    : minimal
      ? room
        ? '#20334A'
        : '#18283B'
      : room
        ? '#183F44'
        : '#17283D'
  return {
    label,
    bounds,
    background,
    radius: minimal ? 20 : 10,
    face: {
      picture,
      iconX: hero ? width - 172 : inset,
      iconY: hero ? 38 : large ? 22 : Math.round((height - 36) / 2),
      left,
      textWidth,
      titleY: single ? Math.round((height - 32) / 2) : hero ? 43 : large ? 83 : 15,
      titleColor: hero ? '#21353B' : single ? '#F1F6FF' : '#B9CCE1',
      valueY: hero ? 92 : large ? 133 : 51,
      valueColor: hero ? '#102B33' : accentColor,
      digits:
        hero ||
        (large && (c.type === 'light-card' || c.type === 'temperature' || c.type === 'climate')),
    },
  }
}

// Los dos valores pertenecen a un único sensor y ocupan una sola plaza.
// Con una columna alta, cada lectura dispone de todo el ancho.
function ambientPanels(card: DeviceCard, width: number, height: number) {
  if (card.controls.length || card.readings.length !== 2) return []
  const temperature = card.readings.find((r) => r.kind === 'temperature')
  const humidity = card.readings.find((r) => r.kind === 'humidity')
  if (!temperature || !humidity) return []
  const stacked = height === 368 && width === 504
  const w = stacked ? width : (width - 8) / 2
  const h = stacked ? (height - 8) / 2 : height
  const compact = w < 504
  const mid = h / 2
  return [temperature, humidity].map((reading, i) => ({
    reading,
    title: i ? 'Humedad' : 'Temperatura',
    background: roomPalette[reading.kind]![0],
    picture: roomPalette[reading.kind]![2]!,
    bounds: { left: stacked ? 0 : i * (w + 8), top: stacked ? i * (h + 8) : 0, width: w, height: h },
    iconSize: compact ? 64 : 144,
    iconX: w - (compact ? 74 : 172),
    iconY: compact ? 13 : mid - 72,
    left: compact ? 16 : 30,
    textWidth: compact ? w - 32 : w - 212,
    titleY: mid - 60,
    valueY: mid - 4,
  }))
}

// Las tarjetas crecen hasta ocupar la página. Con tres, la primera ocupa ambas filas.
export function roomAppearance(card: DeviceCard, index: number, count: number) {
  const first = index === 0
  const tall = count < 3 || (count === 3 && first)
  const bounds = {
    left: (count === 3 ? !first : index % 2 === 1) ? 516 : 4,
    top: (count === 3 ? index === 2 : index >= 2) ? 272 : 84,
    width: count === 1 ? 1016 : 504,
    height: tall ? 368 : 180,
  }
  const tone = card.kind === 'environment' || card.kind === 'sensor' ? card.primary.kind : card.kind
  const [background, accent, art] =
    (Object.hasOwn(roomPalette, tone) ? roomPalette[tone] : undefined) ??
    (['#1C3047', '#80E5D2', undefined] as const)
  const bright = tone === 'temperature' || tone === 'humidity'
  const picture =
    card.kind === 'contact' && card.primary.kind === 'window'
      ? 'hero_window'
      : count === 1 && (tone === 'cover' || tone === 'fan')
        ? 'hero_' + art
        : art
  const illustrated = picture?.startsWith('hero_') ?? false
  return {
    bounds,
    panels: ambientPanels(card, bounds.width, bounds.height),
    background,
    accent,
    picture,
    illustrated,
    bright,
    ink: bright ? '#19313B' : '#F1F6FF',
  }
}
const roomPalette: Record<string, readonly [string, string, string?]> = {
  temperature: ['#FFE0B2', '#102B33', 'hero_sun'],
  humidity: ['#B5EFE3', '#102B33', 'hero_drop'],
  climate: ['#173752', '#95D3FF', 'air'],
  cover: ['#30294B', '#C6B4FF', 'blinds'],
  light: ['#403325', '#FFD28A', 'bulb'],
  fan: ['#1A3A41', '#A8F0E3', 'fan'],
  access: ['#412B36', '#FFA4B4'],
  switch: ['#1A3A41', '#85E7D7'],
  strip: ['#1A3A41', '#85E7D7'],
  valve: ['#273450', '#94C9FF'],
  motion: ['#412B36', '#FFA4B4'],
  contact: ['#412B36', '#FFA4B4'],
}
export const drawer = { compact: 478, wide: 856 }
