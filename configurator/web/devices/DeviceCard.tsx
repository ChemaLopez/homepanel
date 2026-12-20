import type { ClimateValues } from '../../domain/climate.ts'
import { PowerSwitch } from './PowerSwitch'
import { paint } from './color'
import { available, displayed, title, type Device, type LightValues } from '../../domain/device.ts'

export type Simulation = LightValues & ClimateValues & { state?: string }
export type Simulate = (values: Simulation) => void

interface Props {
  device: Device
  onChange: Simulate
  onOpen: () => void
}
export function DeviceCard({ device, onChange, onOpen }: Props) {
  const ready = available(device.state)
  return (
    <div className="tile">
      <button disabled={!device.controls.length || !ready} onClick={onOpen}>
        {device.domain === 'light' && device.controls.length > 0 && ready && (
          <i
            className="light-dot"
            style={{
              backgroundColor:
                device.state === 'on' ? paint(device.rgb_color ?? [255, 195, 102]) : '#698099',
            }}
          />
        )}
        {title(device)}
        <br />
        <span>{displayed(device)}</span>
        {ready && device.controls.length > 0 && <span className="adjust">Ajustar ›</span>}
      </button>
      {ready && (device.domain === 'light' || device.domain === 'switch') && (
        <PowerSwitch
          name={title(device)}
          on={device.state === 'on'}
          onToggle={() => onChange({ state: device.state === 'on' ? 'off' : 'on' })}
        />
      )}
    </div>
  )
}
