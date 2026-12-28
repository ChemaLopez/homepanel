import { ClimateDetail, LightDetail } from '@homepanel/design-system/details'
import type { DeviceCard } from '@homepanel/schema/domain/card.ts'
import { available, title, type Device } from '@homepanel/schema/domain/device.ts'
import { climateLabel } from '@homepanel/schema/domain/climate.ts'

import type { DetailAction, LightDetailTab } from '@homepanel/schema/domain/detail.ts'
import { panelImages } from '../../ui/panel/panelImages'

export function ReadingDetail({ entity, card, offline, close, initialTab, apply }: {
  entity: Device
  card: DeviceCard | undefined
  offline: boolean
  close: () => void
  initialTab?: LightDetailTab
  apply?: (action: DetailAction) => void
}) {
  const state = entity.state
  const ready = !offline && available(state)
  const props = { title: title(entity), ready, close, images: panelImages, apply }
  if (entity.domain === 'light') {
    const low = entity.min ?? 2000, high = entity.max ?? 6500
    return <LightDetail {...props} on={state === 'on'} capabilities={entity.controls}
      level={entity.brightness ?? 204} color={entity.rgb_color ?? [255, 145, 54]}
      kelvin={Math.min(high, Math.max(low, entity.color_temp_kelvin ?? 3200))}
      low={low} high={high} effects={entity.effects} effect={entity.effect} initialTab={initialTab} />
  }
  if (entity.domain !== 'climate') return null
  const sensor = card?.readings.find((r) => r.kind === 'temperature' && r.entity.domain === 'sensor')?.entity
  const current = entity.current_temperature
  const ambient = ready ? sensor
    ? available(sensor.state) ? sensor.state + (sensor.unit ?? '') : '--'
    : current == null ? '--' : current + (entity.unit ?? '') : '--'
  return <ClimateDetail {...props} on={ready && state !== 'off'} mode={ready ? state! : 'off'}
    action={entity.hvac_action} fan={entity.fan_mode} modes={entity.modes} fans={entity.fans}
    low={entity.min} high={entity.max} step={entity.step} temperature={entity.temperature}
    ambient={ambient} unit={entity.unit ?? ''} canAdjust={entity.controls.includes('temperature')}
    label={climateLabel} />
}
