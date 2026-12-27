import { ClimateDetail, LightDetail } from '@homepanel/design-system/details'
import type { DeviceCard } from '@homepanel/schema/domain/card.ts'
import { available, title, type Device } from '@homepanel/schema/domain/device.ts'
import { climateLabel } from '@homepanel/schema/domain/climate.ts'

const icons = import.meta.glob(
  '../../../../../../../firmware/assets/icons/{power-on,power-off,cool,heat,dry,fan_only,auto}.svg',
  { eager: true, import: 'default', query: '?url&no-inline' },
)
export const detailImages = Object.fromEntries(
  Object.entries(icons).map(([path, url]) => [path.split('/').at(-1)!.slice(0, -4).replace('-', '_'), String(url)]),
)

export function ReadingDetail({ entity, card, offline, close, values, apply }: {
  entity: Device
  card: DeviceCard | undefined
  offline: boolean
  close: () => void
  values?: string[]
  apply?: (action: string, value: string) => void
}) {
  const state = values?.[0] ?? entity.state
  const ready = !offline && available(state)
  const props = { title: title(entity), ready, close, images: detailImages, apply }
  const sensor = card?.readings.find((r) => r.kind === 'temperature' && r.entity.domain === 'sensor')?.entity
  const number = (slot: number, fallback?: number | null) => {
    const raw = values?.[slot]
    return raw && Number.isFinite(Number(raw)) ? Number(raw) : fallback
  }
  if (entity.domain === 'light') {
    const color = values?.[3]?.match(/\d+/g)?.map(Number)
    const low = entity.min ?? 2000, high = entity.max ?? 6500
    return <LightDetail {...props} on={state === 'on'} capabilities={entity.controls}
      level={number(1, entity.brightness) || 204} color={color?.length === 3 ? color : entity.rgb_color ?? [255, 145, 54]}
      kelvin={Math.min(high, Math.max(low, number(2, entity.color_temp_kelvin) || 3200))}
      low={low} high={high} effects={entity.effects} effect={values?.[4] ?? entity.effect} />
  }
  if (entity.domain !== 'climate') return null
  const current = number(2, entity.current_temperature)
  const ambient = ready ? sensor
    ? available(sensor.state) ? sensor.state + (sensor.unit ?? '') : '--'
    : current == null ? '--' : current + (entity.unit ?? '') : '--'
  return <ClimateDetail {...props} on={state !== 'off'} mode={state ?? 'off'}
    action={values ? values[4] : entity.hvac_action} fan={values?.[3] ?? entity.fan_mode}
    modes={entity.modes} fans={entity.fans} low={entity.min} high={entity.max} step={entity.step}
    temperature={number(1, entity.temperature)} ambient={ambient} unit={entity.unit ?? ''}
    canAdjust={entity.controls.includes('temperature')} label={climateLabel} />
}
