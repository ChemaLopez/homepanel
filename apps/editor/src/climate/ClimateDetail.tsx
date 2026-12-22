import { useState, type CSSProperties } from 'react'
import { adjustable, climateLabel, target, type Climate } from '@homepanel/schema/domain/climate.ts'
import { title } from '@homepanel/schema/domain/device.ts'
import type { Simulate } from '../devices/DeviceCard'
import './climate.css'

import { PowerSwitch } from '../devices/PowerSwitch'
import cool from '../../../../firmware/assets/icons/cool.svg?no-inline'
import heat from '../../../../firmware/assets/icons/heat.svg?no-inline'
import dry from '../../../../firmware/assets/icons/dry.svg?no-inline'
import fan_only from '../../../../firmware/assets/icons/fan_only.svg?no-inline'
import auto from '../../../../firmware/assets/icons/auto.svg?no-inline'

const icons: Record<string, string> = { cool, heat, dry, fan_only, auto }

interface Props {
  device: Climate
  onChange: Simulate
  onClose: () => void
}
export function ClimateDetail({ device: d, onChange, onClose }: Props) {
  const modes = d.modes.filter((mode) => mode !== 'off')
  const [last, setLast] = useState(d.state && d.state !== 'off' ? d.state : modes[0])
  const on = d.state !== 'off'
  const value = target(d, 0)
  const enabled = adjustable(d)
  const fraction = enabled ? (value - d.min) / (d.max - d.min) : 0
  const unit = d.unit || '°'
  function mode(state: string) {
    if (state !== 'off') setLast(state)
    onChange({ state, hvac_action: null })
  }
  return (
    <div className={'light-detail climate ' + d.state}>
      <div className="light-header">
        <button className="light-back" aria-label="Volver" onClick={onClose}>
          ‹
        </button>
        <b>{title(d)}</b>
        <span className="hvac-status">{climateLabel(d.hvac_action || d.state || '')}</span>
        {d.modes.includes('off') && last && (
          <PowerSwitch name={title(d)} on={on} onToggle={() => mode(on ? 'off' : last)} />
        )}
      </div>
      <div className="light-body">
        <div className="thermostat">
          <div className="dial" style={{ '--arc': fraction * 270 + 'deg' } as CSSProperties}>
            <span>{enabled ? 'Objetivo' : 'Ambiente'}</span>
            <strong>
              {enabled ? value : (d.current_temperature ?? '—')}
              <sup>{unit}</sup>
            </strong>
            <span>
              {enabled && d.current_temperature != null
                ? 'Ambiente  ' + d.current_temperature + unit
                : climateLabel(d.state || '')}
            </span>
          </div>
          {enabled && (
            <div className="temperature-buttons">
              <button
                aria-label="Bajar temperatura"
                disabled={value <= d.min}
                onClick={() => onChange({ temperature: target(d, -1) })}
              >
                −
              </button>
              <button
                aria-label="Subir temperatura"
                disabled={value >= d.max}
                onClick={() => onChange({ temperature: target(d, 1) })}
              >
                +
              </button>
            </div>
          )}
        </div>
        <div className="light-controls">
          {modes.length > 0 && (
            <div>
              <h3>Modo</h3>
              <div className="mode-list">
                {modes.map((m) => (
                  <button key={m} aria-pressed={d.state === m} onClick={() => mode(m)}>
                    <img src={icons[m] || auto} alt="" />
                    {climateLabel(m)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {d.fans.length > 0 && (
            <div>
              <h3>Ventilador</h3>
              <div className="fan-list">
                {d.fans.map((fan) => (
                  <button
                    key={fan}
                    disabled={!on}
                    aria-pressed={on && d.fan_mode === fan}
                    onClick={() => onChange({ fan_mode: fan })}
                  >
                    {climateLabel(fan)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
