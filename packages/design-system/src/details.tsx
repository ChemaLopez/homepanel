import { useState, type CSSProperties, type ReactNode } from 'react'
import type { ClimateDetailAction, LightDetailAction, LightDetailTab } from '@homepanel/schema/domain/detail.ts'
import type { RGB } from '@homepanel/schema/domain/device.ts'
import { detailColors as tone } from '@homepanel/schema'
import { climateDetail as climate, lightDetail as light, lightPresets } from '@homepanel/schema/detail-layout'

type Rect = readonly [number, number, number, number]
type Common = {
  title: string
  ready: boolean
  on: boolean
  close: () => void
  images: Record<string, string>
}
const rect = ([left, top, width, height]: Rect): CSSProperties =>
  ({ position: 'absolute', left, top, width, height })
const { ink, panel, controls, button } = tone
const hex = (color: number) => '#' + color.toString(16).padStart(6, '0')
const rgb = (color: number): RGB => [(color >> 16) & 255, (color >> 8) & 255, color & 255]
const cssRgb = (color: number[]) => 'rgb(' + color.join(',') + ')'

function colorPosition(color: number[]) {
  const [red = 0, green = 0, blue = 0] = color
  const max = Math.max(red, green, blue)
  const spread = max - Math.min(red, green, blue)
  const hue = !spread ? 0
    : max === red ? (green - blue) / spread
    : max === green ? (blue - red) / spread + 2
    : (red - green) / spread + 4
  const angle = hue * Math.PI / 3
  const distance = max ? light.wheel[2] / 2 * spread / max : 0
  return {
    left: light.wheel[0] + light.wheel[2] / 2 - 17 + Math.round(distance * Math.sin(angle)),
    top: light.wheel[1] + light.wheel[3] / 2 - 17 - Math.round(distance * Math.cos(angle)),
  }
}

function Block({ bounds, children, click, style, label, active }: {
  bounds: Rect
  label?: string
  active?: boolean
  children?: ReactNode
  click?: () => void
  style?: CSSProperties
}) {
  const visual: CSSProperties = {
    ...rect(bounds), display: 'grid', placeItems: 'center', overflow: 'hidden', border: 0,
    padding: 0, borderRadius: 12, color: ink, background: panel,
    font: '400 26px Panel, sans-serif', letterSpacing: 0, ...style,
  }
  return click ? <button type="button" style={visual} aria-label={label} aria-pressed={active} onClick={click}>{children}</button>
    : <div style={visual}>{children}</div>
}

function Power({ bounds, on, click, images }: {
  bounds: Rect
  on: boolean
  click: () => void
  images: Record<string, string>
}) {
  return <button type="button" role="switch" aria-label="Encendido" aria-checked={on}
    onClick={click} style={{ ...rect(bounds), background: 'transparent', border: 0, padding: 0 }}>
    <img alt="" src={images[on ? 'power_on' : 'power_off']} width={bounds[2]} height={bounds[3]} />
  </button>
}

export function LightDetail({ title, ready, on, close, images, level, color, kelvin, low, high, effects,
  effect, capabilities, initialTab, apply }: Common & {
  level: number
  color: RGB
  kelvin: number
  low: number
  high: number
  effects: string[]
  effect?: string | null
  capabilities: readonly string[]
  initialTab?: LightDetailTab
  apply?: (action: LightDetailAction) => void
}) {
  const [localPower, power] = useState(on)
  const powered = apply ? on : localPower
  const [brightness, setBrightness] = useState(level)
  const [white, setWhite] = useState(kelvin)
  const [channels, setChannels] = useState(color)
  const [selectedEffect, selectEffect] = useState(effect ?? '')
  const tabs = ([
    ['rgb_color', 'Color'], ['color_temp_kelvin', 'Blancos'], ['effect', 'Efectos'],
  ] as const).filter(([key]) => capabilities.includes(key))
  const [mode, setMode] = useState(tabs.find(([key]) => key === initialTab)?.[0] ?? tabs[0]?.[0])
  const compact = capabilities.length === 1 && capabilities.includes('brightness')
  const width = compact ? 478 : 856
  const tabStart = 724 - 132 * tabs.length
  const colorMode = mode === 'rgb_color'
  const fraction = Math.min(1, Math.max(0, (white - low) / Math.max(1, high - low)))
  const warm = Math.max(0, 1 - 2 * fraction), cool = Math.max(0, 2 * fraction - 1)
  const tint = colorMode ? cssRgb(channels)
    : cssRgb([255 - 80 * cool, 255 - 99 * warm - 41 * cool, 255 - 171 * warm].map(Math.round))
  function setColor(next: RGB) {
    setChannels(next)
    apply?.({ type: 'rgb_color', value: next })
  }
  function channel(index: number, value: number): RGB {
    const next: RGB = [...channels]
    next[index] = value
    return next
  }
  function slider(bounds: Rect, key: string, value: number, min: number, max: number, to: string,
    change: (value: number) => void, commit: (value: number) => void, from = '#27374c') {
    return <>
      <Block bounds={[compact ? 12 : 399, bounds[1] - 13, 111, 60]} style={{ background: controls }}>{key}</Block>
      <input type="range" className="card-detail-slider" aria-label={key} min={min} max={max}
        value={value} onChange={(e) => change(e.currentTarget.valueAsNumber)}
        onPointerUp={(e) => commit(e.currentTarget.valueAsNumber)}
        onKeyUp={(e) => {
          if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key))
            commit(e.currentTarget.valueAsNumber)
        }}
        style={{ ...rect(bounds), background: 'linear-gradient(90deg, ' + from + ', ' + to + ')' }} />
      <Block bounds={[compact ? 356 : 724, bounds[1] - 13, 110, 60]} style={{ background: controls }}>
        {key === 'Brillo' ? Math.round(value * 100 / 255) + ' %' : value + (key === 'Blanco' ? ' K' : '')}
      </Block>
    </>
  }
  return <div className="card-detail" style={{ width }}>
    <Block bounds={light.back} label="Volver" click={close} style={{ background: button }}>&lt;</Block>
    <Block bounds={[light.title[0], light.title[1], (tabs.length > 1 ? tabStart : compact ? 358 : 724) - 152, light.title[3]]}>
      {ready ? title : 'No disponible'}
    </Block>
    {ready && <>
      <Block bounds={light.sample} style={{ background: tint, opacity: powered ? Math.max(38, brightness) / 255 : 15 / 255, borderRadius: '50%' }} />
      <Power bounds={compact ? [358, 13, 100, 56] : light.power} on={powered} click={() => { power(!powered); apply?.({ type: 'toggle' }) }} images={images} />
      {tabs.length > 1 && tabs.map(([key, name], i) =>
        <Block key={key} bounds={[tabStart + i * 132, 12, 125, 58]} click={() => setMode(key)} active={key === mode}
          style={{ background: key === mode ? tone.selected : tone.tab }}>{name}</Block>)}
      {!compact && <Block bounds={light.tracks} style={{ background: controls }} />}
      {colorMode ? <>
        <button type="button" aria-label="Rueda de color" className="card-detail-wheel" style={rect(light.wheel)}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerUp={(e) => {
            const box = e.currentTarget.getBoundingClientRect()
            const x = (e.clientX - box.left) / box.width - 0.5
            const y = (e.clientY - box.top) / box.height - 0.5
            const hue = (Math.atan2(x, -y) / (Math.PI / 3) + 6) % 6
            const saturation = Math.min(1, Math.hypot(x, y) * 2)
            const primary = (offset: number) => {
              const k = (offset + hue) % 6
              return Math.round(255 * (1 - saturation * Math.max(0, Math.min(k, 4 - k, 1))))
            }
            setColor([primary(5), primary(3), primary(1)])
          }} onClick={(e) => { if (!e.detail) setColor(rgb(lightPresets[0])) }} />
        <div aria-hidden="true" style={{
          position: 'absolute', ...colorPosition(channels), width: 34, height: 34,
          borderRadius: '50%', border: '5px solid white', background: tint, pointerEvents: 'none',
        }} />
        {lightPresets.map((value, i) => <Block key={value} bounds={[22 + 45 * i, 393, 37, 37]}
          click={() => setColor(rgb(value))} style={{ borderRadius: '50%', background: hex(value),
            outline: cssRgb(rgb(value)) === tint ? '2px solid white' : undefined }}>
          <span className="card-detail-label">{'Muestra ' + (i + 1)}</span>
        </Block>)}
        {[light.red, light.green, light.blue].map((bounds, i) => <div key={i}>
          {slider(bounds, ['Rojo', 'Verde', 'Azul'][i]!, channels[i] ?? 0, 0, 255,
            ['#ff4959', '#24e28a', '#528bff'][i]!,
            (value) => setChannels(channel(i, value)),
            (value) => setColor(channel(i, value)))}
        </div>)}
      </> : <Block bounds={compact ? light.compactWhite : light.white} style={{ borderRadius: '50%', background: tint }} />}
      {mode === 'color_temp_kelvin' && <>
        {slider(light.kelvin, 'Blanco', white, low, high, '#afd6ff', setWhite, (value) => apply?.({ type: 'color_temp_kelvin', value }), '#ff9c54')}
        {['Cálido', 'Neutro', 'Frío'].map((name, i) => <Block key={name}
          bounds={[402 + i * 144, 233, 140, 65]} style={{ background: button }}
          click={() => { const value = Math.floor(low + (high - low) * i / 2); setWhite(value); apply?.({ type: 'color_temp_kelvin', value }) }}>{name}</Block>)}
      </>}
      {mode === 'effect' && effects.length > 0 && <Block bounds={light.effect} style={{ background: button }}
        click={() => { const next = effects[(effects.indexOf(selectedEffect) + 1) % effects.length]!; selectEffect(next); apply?.({ type: 'effect', value: next }) }}>
        Efecto: {selectedEffect} &gt;
      </Block>}
      {capabilities.includes('brightness') && slider(compact ? light.compactBrightness : light.brightness,
        'Brillo', brightness, 1, 255, tint, setBrightness, (value) => apply?.({ type: 'brightness', value }))}
    </>}
  </div>
}

export function ClimateDetail({ title, ready, on, close, images, mode, action, fan, modes, fans,
  low, high, step, temperature, ambient, unit, canAdjust, label, apply }: Common & {
  mode: string
  action?: string | null
  fan?: string | null
  modes: string[]
  fans: string[]
  low: number
  high: number
  step: number
  temperature?: number | null
  ambient: string
  unit: string
  canAdjust: boolean
  label: (key: string) => string
  apply?: (action: ClimateDetailAction) => void
}) {
  const [current, setMode] = useState(mode)
  const [last, remember] = useState(on ? mode : modes.find((m) => m !== 'off'))
  const [speed, setSpeed] = useState(fan)
  const [target, setTarget] = useState(temperature)
  const enabled = current !== 'off'
  const adjust = ready && canAdjust && target != null && !['off', 'fan_only', 'dry'].includes(current)
  const tint = !enabled ? '#91a5bd' : current === 'heat' ? tone.heat : current === 'cool' ? tone.cool : tone.focus
  function change(next: string) {
    setMode(next)
    if (next !== 'off') remember(next)
    apply?.({ type: 'hvac_mode', value: next })
  }
  function offset(delta: number) {
    if (target == null) return
    const next = low + (Math.round((target - low) / step) + delta) * step
    const value = Number(Math.max(low, Math.min(high, next)).toFixed(2))
    setTarget(value)
    if (value !== target) apply?.({ type: 'temperature', value })
  }
  const span = adjust ? Math.max(0, Math.min(270, 270 * (target - low) / Math.max(step, high - low))) : 0
  function choices(values: string[], selected: string | null | undefined, y: number, name: string,
    choose: (value: string) => void, icons = false) {
    if (!values.length) return null
    const width = Math.floor(398 / Math.min(3, values.length))
    return <div key={name}>
      <Block bounds={[22, y, 386, 40]} style={{ background: controls, placeItems: 'center start' }}>{name}</Block>
      <div className="card-detail-options" style={{ ...rect([20, y + 47, 398, icons ? 113 : 75]), overflowX: 'auto', opacity: !icons && !enabled ? 0.4 : 1 }}>
        {values.map((key, index) => <Block key={key} bounds={[index * width, 0, width - 8, icons ? 104 : 66]}
          click={icons || enabled ? () => choose(key) : undefined} active={key === selected}
          style={{ color: key === selected ? tint : ink, background: key === selected
            ? 'color-mix(in srgb, ' + tint + ' 15%, ' + controls + ')' : tone.option,
            border: '2px solid ' + (key === selected ? tint : tone.option), alignContent: 'center', gap: 5 }}>
          {icons && <img alt="" width={38} height={38}
            src={images[['heat', 'cool', 'dry', 'fan_only'].includes(key) ? key : 'auto']} />}
          {label(key)}
        </Block>)}
      </div>
    </div>
  }
  return <div className="card-detail" style={{ width: 856 }}>
    <Block bounds={climate.back} label="Volver" click={close} style={{ background: button }}>&lt;</Block>
    <Block bounds={climate.name} style={{ background: tone.tab }}>{title}</Block>
    <Block bounds={climate.action} style={{ color: tint }}>
      {ready ? label(current === mode && action && action !== 'None' ? action : current) : 'No disponible'}
    </Block>
    {ready && last && modes.includes('off') && <Power bounds={climate.power} on={enabled}
      images={images} click={() => change(enabled ? 'off' : last)} />}
    <div style={rect(climate.dial)}>
      <svg viewBox="0 0 300 300" width={300} height={300} aria-hidden="true">
        <circle cx={150} cy={150} r={141} pathLength={360} fill="none" stroke={tone.option}
          strokeWidth={16} strokeLinecap="round" strokeDasharray="270 360" transform="rotate(135 150 150)" />
        {span > 0 && <circle cx={150} cy={150} r={141} pathLength={360} fill="none" stroke={tint}
          strokeWidth={16} strokeLinecap="round" strokeDasharray={span + ' 360'} transform="rotate(135 150 150)" />}
      </svg>
      <Block bounds={climate.caption}>{adjust ? 'Objetivo' : 'Ambiente'}</Block>
      <Block bounds={climate.target} style={{ fontSize: 55 }}>{adjust ? target + unit : ambient}</Block>
      {adjust && <Block bounds={climate.ambient} style={{ color: tint }}>Ambiente {ambient}</Block>}
    </div>
    {adjust && <>
      <Block bounds={climate.minus} label="Bajar consigna" style={{ background: button }} click={() => offset(-1)}>-</Block>
      <Block bounds={climate.plus} label="Subir consigna" style={{ background: button }} click={() => offset(1)}>+</Block>
    </>}
    {ready && <div style={{ ...rect(climate.options), background: controls, borderRadius: 12 }}>
      {choices(modes.filter((key) => key !== 'off'), current, 21, 'Modo', change, true)}
      {choices(fans, enabled ? speed : null, 202, 'Ventilador', (value) => { setSpeed(value); apply?.({ type: 'fan_mode', value }) })}
    </div>}
  </div>
}
