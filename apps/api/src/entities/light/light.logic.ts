import { available, displayed, lightDetail, source, title, type Component, type Device, type RGB } from '../shared/panel-contract.ts'
import type { LightState } from './light.contract.ts'

export function normalizeLightState(entity: Device, offline: boolean): LightState | undefined {
  if (entity.domain !== 'light') return undefined

  const minKelvin = entity.min ?? 2000
  const maxKelvin = entity.max ?? 6500
  return {
    title: title(entity),
    status: offline ? 'offline' : available(entity.state) ? 'ready' : 'unavailable',
    on: entity.state === 'on',
    reading: displayed(entity),
    brightness: entity.brightness,
    color: entity.rgb_color ?? [255, 145, 54],
    kelvin: Math.min(maxKelvin, Math.max(minKelvin, entity.color_temp_kelvin ?? 3200)),
    minKelvin, maxKelvin,
    effect: entity.effect ?? '',
    effects: entity.effects,
    capabilities: entity.controls,
  }
}

export function lightBrightnessLabel(value: number) {
  return Math.round(value * 100 / 255) + ' %'
}

export function lightHomeReading(config: Component, state: LightState) {
  if (state.status === 'offline') return 'Sin conexión'
  if (state.status === 'unavailable') return 'No disponible'
  if (source(config)?.attribute === 'brightness')
    return state.brightness == null ? '--' : lightBrightnessLabel(state.brightness)
  if (!config.properties.showBrightness) return state.on ? 'Encendido' : 'Apagado'
  return state.reading
}

export const lightRgbCss = (color: RGB) => `rgb(${color.join(',')})`
export const lightFromHex = (color: number): RGB => [(color >> 16) & 255, (color >> 8) & 255, color & 255]

export function lightWithChannel(color: RGB, index: number, value: number): RGB {
  const next: RGB = [...color]
  next[index] = value
  return next
}

export function lightColorPosition([red, green, blue]: RGB) {
  const max = Math.max(red, green, blue)
  const spread = max - Math.min(red, green, blue)
  const hue = !spread ? 0
    : max === red ? (green - blue) / spread
    : max === green ? (blue - red) / spread + 2
    : (red - green) / spread + 4
  const angle = hue * Math.PI / 3
  const [left, top, width, height] = lightDetail.wheel
  const distance = max ? width / 2 * spread / max : 0
  return {
    left: left + width / 2 - 17 + Math.round(distance * Math.sin(angle)),
    top: top + height / 2 - 17 - Math.round(distance * Math.cos(angle)),
  }
}

/** Proyecta el puntero sobre la rueda a partir de sus dimensiones visibles. */
export function lightColorFromWheel(x: number, y: number): RGB {
  const hue = (Math.atan2(x, -y) / (Math.PI / 3) + 6) % 6
  const saturation = Math.min(1, Math.hypot(x, y) * 2)
  function channel(offset: number) {
    const k = (offset + hue) % 6
    return Math.round(255 * (1 - saturation * Math.max(0, Math.min(k, 4 - k, 1))))
  }
  return [channel(5), channel(3), channel(1)]
}

export function lightWhiteTint(kelvin: number, min: number, max: number): RGB {
  const fraction = Math.min(1, Math.max(0, (kelvin - min) / Math.max(1, max - min)))
  const warm = Math.max(0, 1 - 2 * fraction)
  const cool = Math.max(0, 2 * fraction - 1)
  return [Math.round(255 - 80 * cool), Math.round(255 - 99 * warm - 41 * cool), Math.round(255 - 171 * warm)]
}
