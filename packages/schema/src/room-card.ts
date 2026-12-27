// Posiciones del frente de Habitaciones para la tarjeta compacta y la grande.
export function roomReadingFace(width: number, height: number, illustrated: boolean) {
  const middle = Math.floor(height / 2)
  const compact = width < 472 || height < 180
  return {
    compact,
    titleX: compact ? 10 : illustrated ? 28 : 72,
    titleY: compact ? 10 : middle - 53,
    readingX: compact ? 10 : 28,
    readingY: compact ? 46 : middle - 6,
    iconX: illustrated ? width - 166 : 22,
    iconY: illustrated ? middle - 72 : middle - 56,
    statusY: height - 60,
    powerX: compact ? width >= 220 ? width - 112 : Math.floor((width - 100) / 2)
      : width - (illustrated ? 144 : 124),
    powerY: compact ? Math.floor((height - 56) / 2) : illustrated ? height - 78 : middle - 28,
    right: illustrated ? 184 : 32,
  }
}
