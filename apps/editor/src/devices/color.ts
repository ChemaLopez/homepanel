import type { RGB } from '@homepanel/schema/domain/device.ts'

// The rim is pure hue, the centre is white. Brightness is an independent HA attribute.
export function wheelColor(x: number, y: number): RGB {
  const h = ((Math.atan2(x, -y) * 3) / Math.PI + 6) % 6
  const s = Math.min(1, Math.hypot(x, y))
  function channel(offset: number) {
    const k = (h + offset) % 6
    return Math.round(255 * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))))
  }
  return [channel(5), channel(3), channel(1)]
}

export function marker([r, g, b]: RGB) {
  const high = Math.max(r, g, b)
  const span = high - Math.min(r, g, b)
  if (!span) return { x: 0, y: 0 }
  const h = high === r ? (g - b) / span : high === g ? 2 + (b - r) / span : 4 + (r - g) / span
  const angle = (h * Math.PI) / 3
  return { x: (Math.sin(angle) * span) / high, y: (-Math.cos(angle) * span) / high }
}

export const paint = (rgb: RGB) => 'rgb(' + rgb.join(',') + ')'

export const presets: [string, RGB][] = [
  ['Rojo', [255, 48, 70]],
  ['Naranja', [255, 142, 36]],
  ['Amarillo', [255, 225, 48]],
  ['Verde', [36, 226, 122]],
  ['Cian', [25, 200, 255]],
  ['Azul', [67, 99, 255]],
  ['Violeta', [180, 85, 255]],
  ['Rosa', [255, 78, 176]],
]

export function whiteColor(fraction: number): RGB {
  const warm = Math.max(0, 1 - 2 * fraction)
  const cool = Math.max(0, 2 * fraction - 1)
  return [255 - 80 * cool, 255 - 99 * warm - 41 * cool, 255 - 171 * warm]
}
