import { isProfile } from './domain/appliance.ts'
import { colors } from './colors.ts'
import type { DeviceCard } from './domain/card.ts'
import { definitions, type Component, type Kind } from './components.ts'
import { pixels, pageFrame, roomLayout } from './layout.ts'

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

// Coordenadas locales al botón. El editor superpone sus zonas de selección a los rectángulos de LVGL.
export function appearance(c: Component, frame = pageFrame()) {
  const { title, icon, roomIcon, accentColor } = c.properties
  const label = c.type === 'icon' ? icon : title || definitions[c.type][0]
  const bounds = pixels(c.layout, frame)
  const { width, height } = bounds
  if (c.type === 'icon' || c.layout.columns < 2)
    return { label, bounds, background: colors.surface, radius: 12, face: null }

  const room = c.type === 'room'
  const hero = width >= 472 && height >= 220 && (c.type === 'temperature' || c.type === 'humidity')
  const large = height >= 220
  const art = room ? roomIcon : symbols[c.type]
  const picture = hero ? 'hero_' + art : art
  const single = !definitions[c.type][1] && c.type !== 'clock'
  const inset = hero ? 30 : large ? 24 : 16
  const left = large || !picture ? inset : 68
  const textWidth = width - left - inset - (hero ? 152 : 0)
  const background = hero
    ? c.type === 'temperature'
      ? colors.temperature
      : colors.humidity
    : room
      ? colors.raised
      : colors.tile
  return {
    label,
    bounds,
    background,
    radius: 20,
    face: {
      picture,
      iconX: hero ? width - 172 : inset,
      iconY: hero ? 38 : large ? 22 : Math.round((height - 36) / 2),
      left,
      textWidth,
      titleY: single ? Math.round((height - 32) / 2) : hero ? 43 : large ? 83 : 15,
      titleColor: hero ? colors.label : single ? colors.text : colors.secondary,
      valueY: hero ? 92 : large ? 133 : 51,
      valueColor: hero ? colors.ink : accentColor,
      digits:
        hero ||
        (large && (c.type === 'light-card' || c.type === 'temperature' || c.type === 'climate')),
    },
  }
}

// Los dos valores pertenecen a un único sensor y ocupan una sola plaza.
// Con una columna alta, cada lectura dispone de todo el ancho.
function ambientPanels(card: DeviceCard, width: number, height: number) {
  if (
    isProfile(card.kind) ||
    width < 472 ||
    height < 180 ||
    card.controls.length ||
    card.readings.length !== 2
  )
    return []
  const temperature = card.readings.find((r) => r.kind === 'temperature')
  const humidity = card.readings.find((r) => r.kind === 'humidity')
  if (!temperature || !humidity) return []
  const stacked = height === 368 && width <= 504
  const w = stacked ? width : (width - 8) / 2
  const h = stacked ? (height - 8) / 2 : height
  const compact = w < 472
  const mid = h / 2
  return [temperature, humidity].map((reading, i) => ({
    reading,
    title: i ? 'Humedad' : 'Temperatura',
    background: roomPalette[reading.kind]![0],
    picture: roomPalette[reading.kind]![2]!,
    bounds: {
      left: stacked ? 0 : i * (w + 8),
      top: stacked ? i * (h + 8) : 0,
      width: w,
      height: h,
    },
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
export function roomAppearance(
  card: DeviceCard,
  index: number,
  count: number,
  bounds = roomLayout(Array(count).fill(undefined))[index]!.bounds,
) {
  const tone = card.kind === 'environment' || card.kind === 'sensor' ? card.primary.kind : card.kind
  const [background, accent, art] =
    (Object.hasOwn(roomPalette, tone) ? roomPalette[tone] : undefined) ??
    ([colors['sensor-surface'], colors.sensor, undefined] as const)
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
    ink: bright ? '#19313B' : colors.text,
  }
}
const roomPalette: Record<string, readonly [string, string, string?]> = {
  printer: [colors['sensor-surface'], colors.sensor, 'hero_printer'],
  router: [colors['climate-surface'], colors.climate, 'hero_router'],
  vacuum: [colors['cover-surface'], colors.cover, 'hero_vacuum'],
  temperature: [colors.temperature, colors.ink, 'hero_sun'],
  humidity: [colors.humidity, colors.ink, 'hero_drop'],
  climate: [colors['climate-surface'], colors.climate, 'air'],
  cover: [colors['cover-surface'], colors.cover, 'blinds'],
  light: [colors['light-surface'], colors.light, 'bulb'],
  fan: [colors['fan-surface'], colors.fan, 'fan'],
  access: [colors['access-surface'], colors.error],
  switch: [colors['switch-surface'], colors.switch],
  strip: [colors['switch-surface'], colors.switch],
  valve: [colors['valve-surface'], colors.valve],
  motion: [colors['access-surface'], colors.error],
  contact: [colors['access-surface'], colors.error],
}
