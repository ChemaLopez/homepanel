import { useState, type CSSProperties, type ReactNode } from 'react'
import type { DetailProps } from '../shared/catalog-contract.ts'
import { detailColors as tone, lightDetail as light, lightPresets, type RGB } from '../shared/panel-contract.ts'
import tokens from '../shared/tokens.module.css'
import type { LightAction, LightState } from './light.contract.ts'
import { lightBrightnessLabel, lightColorFromWheel, lightColorPosition, lightFromHex, lightRgbCss, lightWhiteTint, lightWithChannel } from './light.logic.ts'
import styles from './light.module.css'

type Rect = readonly [number, number, number, number]
const rect = ([left, top, width, height]: Rect): CSSProperties => ({ position: 'absolute', left, top, width, height })

function Block({ bounds, children, onClick, style, label, active }: {
  bounds: Rect
  children?: ReactNode
  onClick?: () => void
  style?: CSSProperties
  label?: string
  active?: boolean
}) {
  const visual = { ...rect(bounds), color: tone.ink, background: tone.panel, ...style }
  return onClick
    ? <button className={styles.block} type="button" style={visual} aria-label={label} aria-pressed={active} onClick={onClick}>{children}</button>
    : <div className={styles.block} style={visual}>{children}</div>
}

const rangeKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])

function Slider({ bounds, compact, label, value, min, max, from = '#27374c', to, onChange, onCommit }: {
  bounds: Rect
  compact: boolean
  label: string
  value: number
  min: number
  max: number
  from?: string
  to: string
  onChange: (value: number) => void
  onCommit: (value: number) => void
}) {
  const top = bounds[1] - 13
  return <>
    <Block bounds={[compact ? 12 : 399, top, 111, 60]} style={{ background: tone.controls }}>{label}</Block>
    <input type="range" className={styles.slider} aria-label={label} min={min} max={max} value={value}
      onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      onPointerUp={(event) => onCommit(event.currentTarget.valueAsNumber)}
      onKeyUp={(event) => {
        if (rangeKeys.has(event.key)) onCommit(event.currentTarget.valueAsNumber)
      }}
      style={{ ...rect(bounds), background: `linear-gradient(90deg, ${from}, ${to})` }} />
    <Block bounds={[compact ? 356 : 724, top, 110, 60]} style={{ background: tone.controls }}>
      {label === 'Brillo' ? lightBrightnessLabel(value) : value + (label === 'Blanco' ? ' K' : '')}
    </Block>
  </>
}

const allTabs = [['rgb_color', 'Color'], ['color_temp_kelvin', 'Blancos'], ['effect', 'Efectos']] as const
const colorSliders = [
  [light.red, 'Rojo', '#ff4959'], [light.green, 'Verde', '#24e28a'], [light.blue, 'Azul', '#528bff'],
] as const

export function LightDetail({ state, images, initialTab, onClose, onAction }: DetailProps<LightState, LightAction>) {
  const { capabilities, minKelvin: low, maxKelvin: high, effects } = state
  const [brightness, setBrightness] = useState(state.brightness ?? 204)
  const [white, setWhite] = useState(state.kelvin)
  const [channels, setChannels] = useState(state.color)
  const tabs = allTabs.filter(([key]) => capabilities.includes(key))
  const [mode, setMode] = useState(tabs.find(([key]) => key === initialTab)?.[0] ?? tabs[0]?.[0])
  const compact = capabilities.length === 1 && capabilities.includes('brightness')
  const width = compact ? 478 : 856
  const tabStart = 724 - 132 * tabs.length
  const titleEnd = tabs.length > 1 ? tabStart : compact ? 358 : 724
  const colorMode = mode === 'rgb_color'
  const tint = lightRgbCss(colorMode ? channels : lightWhiteTint(white, low, high))
  const ready = state.status === 'ready'
  const powerBounds = compact ? [358, 13, 100, 56] as const : light.power

  function commitColor(value: RGB) {
    setChannels(value)
    onAction({ type: 'rgb_color', value })
  }
  function commitWhite(value: number) {
    setWhite(value)
    onAction({ type: 'color_temp_kelvin', value })
  }
  function nextEffect() {
    const value = effects[(effects.indexOf(state.effect) + 1) % effects.length]!
    onAction({ type: 'effect', value })
  }

  return <div className={`${tokens.theme} ${styles.detail}`} style={{ width }}>
    <Block bounds={light.back} label="Volver" onClick={onClose} style={{ background: tone.button }}>&lt;</Block>
    <Block bounds={[light.title[0], light.title[1], titleEnd - 152, light.title[3]]}>
      {ready ? state.title : 'No disponible'}
    </Block>
    {ready && <>
      <Block bounds={light.sample} style={{ background: tint, opacity: state.on ? Math.max(38, brightness) / 255 : 15 / 255, borderRadius: '50%' }} />
      <button type="button" className={styles.detailPower} role="switch" aria-label="Encendido" aria-checked={state.on}
        onClick={() => onAction({ type: 'toggle' })} style={rect(powerBounds)}>
        <img alt="" src={images[state.on ? 'power_on' : 'power_off']} width={powerBounds[2]} height={powerBounds[3]} />
      </button>
      {tabs.length > 1 && tabs.map(([key, name], index) =>
        <Block key={key} bounds={[tabStart + index * 132, 12, 125, 58]} onClick={() => setMode(key)} active={key === mode}
          style={{ background: key === mode ? tone.selected : tone.tab }}>{name}</Block>)}
      {!compact && <Block bounds={light.tracks} style={{ background: tone.controls }} />}
      {colorMode ? <>
        <button type="button" aria-label="Rueda de color" className={styles.wheel} style={rect(light.wheel)}
          onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
          onPointerUp={(event) => {
            const box = event.currentTarget.getBoundingClientRect()
            const x = (event.clientX - box.left) / box.width - 0.5
            const y = (event.clientY - box.top) / box.height - 0.5
            commitColor(lightColorFromWheel(x, y))
          }} onClick={(event) => { if (!event.detail) commitColor(lightFromHex(lightPresets[0])) }} />
        <div aria-hidden="true" className={styles.wheelMarker} style={{ ...lightColorPosition(channels), background: tint }} />
        {lightPresets.map((preset, index) => {
          const color = lightRgbCss(lightFromHex(preset))
          return <Block key={preset} bounds={[22 + 45 * index, 393, 37, 37]}
            onClick={() => commitColor(lightFromHex(preset))} style={{ borderRadius: '50%', background: color,
              outline: color === tint ? '2px solid white' : undefined }}>
            <span className={styles.presetLabel}>{'Muestra ' + (index + 1)}</span>
          </Block>
        })}
        {colorSliders.map(([bounds, label, to], index) => <Slider key={label} bounds={bounds} compact={compact}
          label={label} value={channels[index]!} min={0} max={255} to={to}
          onChange={(value) => setChannels(lightWithChannel(channels, index, value))}
          onCommit={(value) => commitColor(lightWithChannel(channels, index, value))} />)}
      </> : <Block bounds={compact ? light.compactWhite : light.white} style={{ borderRadius: '50%', background: tint }} />}
      {mode === 'color_temp_kelvin' && <>
        <Slider bounds={light.kelvin} compact={compact} label="Blanco" value={white} min={low} max={high}
          from="#ff9c54" to="#afd6ff" onChange={setWhite} onCommit={commitWhite} />
        {['Cálido', 'Neutro', 'Frío'].map((name, index) => <Block key={name}
          bounds={[402 + index * 144, 233, 140, 65]} style={{ background: tone.button }}
          onClick={() => commitWhite(Math.floor(low + (high - low) * index / 2))}>{name}</Block>)}
      </>}
      {mode === 'effect' && effects.length > 0 && <Block bounds={light.effect} style={{ background: tone.button }} onClick={nextEffect}>
        Efecto: {state.effect} &gt;
      </Block>}
      {capabilities.includes('brightness') && <Slider bounds={compact ? light.compactBrightness : light.brightness}
        compact={compact} label="Brillo" value={brightness} min={1} max={255} to={tint} onChange={setBrightness}
        onCommit={(value) => onAction({ type: 'brightness', value })} />}
    </>}
  </div>
}
