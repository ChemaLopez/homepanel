type Bounds = { left: number; top: number; width: number; height: number }
type Palette = Record<'temperature' | 'humidity' | 'ink' | 'label' | 'secondary' | 'surface' | 'tile', string>
export type CardProps = {
  bounds: Bounds
  label: string
  columns: number
  accent: string
  colors: Palette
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
export type TileProps = CardProps & { background: string; radius: number; face: Face | null }

export const panelFonts = { body: 26, value: 33, digits: 55 } as const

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

