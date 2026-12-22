import { useState, type CSSProperties } from 'react'
import { title, type Light, type RGB } from '@homepanel/schema/domain/device.ts'
import type { Simulate } from './DeviceCard'
import { PowerSwitch } from './PowerSwitch'
import { ColorWheel } from './ColorWheel'
import { paint, whiteColor } from './color'
import './light.css'

interface SliderProps {
  label: string
  value: number
  min?: number
  max?: number
  text?: string
  gradient: string
  change: (value: number) => void
}
function Slider({ label, value, min = 0, max = 255, text, gradient, change }: SliderProps) {
  return (
    <label className="light-slider">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        aria-label={label}
        aria-valuetext={text ?? String(value)}
        style={{ backgroundImage: 'linear-gradient(90deg,' + gradient + ')' }}
        onChange={(event) => change(event.target.valueAsNumber)}
      />
      <output>{text ?? value}</output>
    </label>
  )
}

const modes = { rgb_color: 'Color', color_temp_kelvin: 'Blancos', effect: 'Efectos' } as const
const channels = ['Rojo', 'Verde', 'Azul'] as const
const tracks = ['#ff4959', '#24e28a', '#528bff']
interface Props {
  light: Light
  onChange: Simulate
  onClose: () => void
}
export function LightDetail({ light, onChange, onClose }: Props) {
  const tabs = light.controls.filter((c) => c !== 'brightness')
  const [mode, setMode] = useState(tabs[0])
  const rgb = light.rgb_color ?? [255, 145, 54]
  const low = light.min ?? 2000
  const high = light.max ?? 6500
  const kelvin = Math.min(high, Math.max(low, light.color_temp_kelvin ?? 3200))
  const brightness = light.brightness ?? 204
  const level = Math.max(1, Math.round((brightness * 100) / 255))
  const on = light.state === 'on'
  const color = mode === 'rgb_color' ? rgb : whiteColor((kelvin - low) / Math.max(high - low, 1))
  const pick = (rgb_color: RGB) => onChange({ state: 'on', rgb_color })
  const white = (color_temp_kelvin: number) => onChange({ state: 'on', color_temp_kelvin })
  const style = {
    '--light': paint(color),
    '--power': on ? Math.max(0.15, level / 100) : 0.06,
  } as CSSProperties

  return (
    <div className="light-detail" style={style}>
      <div className="light-header">
        <button className="light-back" aria-label="Volver" onClick={onClose}>
          ‹
        </button>
        <span className="light-sample" />
        <b>{title(light)}</b>
        {tabs.length > 1 && (
          <div className="light-tabs">
            {tabs.map((key) => (
              <button key={key} aria-pressed={mode === key} onClick={() => setMode(key)}>
                {modes[key]}
              </button>
            ))}
          </div>
        )}
        <PowerSwitch
          name={title(light)}
          on={on}
          onToggle={() => onChange({ state: on ? 'off' : 'on' })}
        />
      </div>
      <div className="light-body">
        {mode === 'rgb_color' ? (
          <ColorWheel rgb={rgb} pick={pick} />
        ) : (
          <div className="white-sample">
            <span />
            {mode === 'color_temp_kelvin' ? kelvin + ' K' : on ? 'Encendida' : 'Apagada'}
          </div>
        )}
        <div className="light-controls">
          {mode === 'rgb_color' &&
            channels.map((label, i) => (
              <Slider
                key={label}
                label={label}
                value={rgb[i] ?? 0}
                gradient={'#27374c,' + tracks[i]}
                change={(v) => {
                  const next: RGB = [...rgb]
                  next[i] = v
                  pick(next)
                }}
              />
            ))}
          {mode === 'color_temp_kelvin' && (
            <>
              <Slider
                label="Blanco"
                min={low}
                max={high}
                value={kelvin}
                text={kelvin + ' K'}
                gradient="#ff9c54,#fff,#afd6ff"
                change={white}
              />
              <div className="white-presets">
                {['Cálido', 'Neutro', 'Frío'].map((name, i) => (
                  <button key={name} onClick={() => white(Math.round(low + (i * (high - low)) / 2))}>
                    {name}
                  </button>
                ))}
              </div>
            </>
          )}
          {mode === 'effect' && (
            <select
              aria-label="Efecto"
              value={light.effect ?? ''}
              onChange={(e) => onChange({ state: 'on', effect: e.target.value })}
            >
              <option value="" disabled>
                Elige un efecto
              </option>
              {light.effects.map((effect) => (
                <option key={effect}>{effect}</option>
              ))}
            </select>
          )}
          {light.controls.includes('brightness') && (
            <Slider
              label="Brillo"
              value={level}
              text={level + ' %'}
              min={1}
              max={100}
              gradient={'#27374c,' + paint(color)}
              change={(v) => onChange({ state: 'on', brightness: Math.round((v * 255) / 100) })}
            />
          )}
        </div>
      </div>
    </div>
  )
}
