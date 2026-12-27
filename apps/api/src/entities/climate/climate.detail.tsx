import { useState, type CSSProperties, type ReactNode } from 'react'
import type { DetailProps } from '../shared/catalog-contract.ts'
import { climateDetail as layout, climateLabel, detailColors as tone } from '../shared/panel-contract.ts'
import tokens from '../shared/tokens.module.css'
import type { ClimateAction, ClimateState } from './climate.contract.ts'
import { climateStepTemperature } from './climate.logic.ts'
import styles from './climate.module.css'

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

const modeIcons = new Set(['heat', 'cool', 'dry', 'fan_only'])

function Choices({ values, selected, top, name, onSelect, images, tint }: {
  values: readonly string[]
  selected: string | null | undefined
  top: number
  name: string
  onSelect?: (value: string) => void
  images?: Record<string, string>
  tint: string
}) {
  if (!values.length) return null
  const width = Math.floor(398 / Math.min(3, values.length))
  return <div>
    <Block bounds={[22, top, 386, 40]} style={{ background: tone.controls, placeItems: 'center start' }}>{name}</Block>
    <div className={styles.options} style={{ ...rect([20, top + 47, 398, images ? 113 : 75]), opacity: onSelect ? 1 : 0.4 }}>
      {values.map((key, index) => {
        const active = key === selected
        return <Block key={key} bounds={[index * width, 0, width - 8, images ? 104 : 66]}
          onClick={onSelect && (() => onSelect(key))} active={active}
          style={{ color: active ? tint : tone.ink, background: active
            ? `color-mix(in srgb, ${tint} 15%, ${tone.controls})` : tone.option,
          border: '2px solid ' + (active ? tint : tone.option), alignContent: 'center', gap: 5 }}>
          {images && <img alt="" width={38} height={38} src={images[modeIcons.has(key) ? key : 'auto']} />}
          {climateLabel(key)}
        </Block>
      })}
    </div>
  </div>
}

export function ClimateDetail({ state, images, onClose, onAction }: DetailProps<ClimateState, ClimateAction>) {
  const { mode, modes, fan, fans, action, temperature, min, max, step, unit, ambient } = state
  const ready = state.status === 'ready'
  const enabled = mode !== 'off'
  const [lastMode, rememberMode] = useState(enabled ? mode : modes.find((option) => option !== 'off'))
  const adjust = ready && state.canAdjust && temperature != null && !['off', 'fan_only', 'dry'].includes(mode)
  const tint = !enabled ? '#91a5bd' : mode === 'heat' ? tone.heat : mode === 'cool' ? tone.cool : tone.focus
  const span = adjust ? Math.max(0, Math.min(270, 270 * (temperature - min) / Math.max(step, max - min))) : 0

  function changeMode(value: string) {
    if (value !== 'off') rememberMode(value)
    onAction({ type: 'hvac_mode', value })
  }
  function offset(direction: number) {
    if (temperature == null) return
    const value = climateStepTemperature(state, temperature, direction)
    if (value !== temperature) onAction({ type: 'temperature', value })
  }

  return <div className={`${tokens.theme} ${styles.detail}`}>
    <Block bounds={layout.back} label="Volver" onClick={onClose} style={{ background: tone.button }}>&lt;</Block>
    <Block bounds={layout.name} style={{ background: tone.tab }}>{state.title}</Block>
    <Block bounds={layout.action} style={{ color: tint }}>
      {ready ? climateLabel(action && action !== 'None' ? action : mode) : 'No disponible'}
    </Block>
    {ready && lastMode && modes.includes('off') && <button type="button" className={styles.power} role="switch"
      aria-label="Encendido" aria-checked={enabled} onClick={() => changeMode(enabled ? 'off' : lastMode)} style={rect(layout.power)}>
      <img alt="" src={images[enabled ? 'power_on' : 'power_off']} width={layout.power[2]} height={layout.power[3]} />
    </button>}
    <div style={rect(layout.dial)}>
      <svg viewBox="0 0 300 300" width={300} height={300} aria-hidden="true">
        <circle cx={150} cy={150} r={141} pathLength={360} fill="none" stroke={tone.option}
          strokeWidth={16} strokeLinecap="round" strokeDasharray="270 360" transform="rotate(135 150 150)" />
        {span > 0 && <circle cx={150} cy={150} r={141} pathLength={360} fill="none" stroke={tint}
          strokeWidth={16} strokeLinecap="round" strokeDasharray={span + ' 360'} transform="rotate(135 150 150)" />}
      </svg>
      <Block bounds={layout.caption}>{adjust ? 'Objetivo' : 'Ambiente'}</Block>
      <Block bounds={layout.target} style={{ fontSize: 55 }}>{adjust ? temperature + unit : ambient}</Block>
      {adjust && <Block bounds={layout.ambient} style={{ color: tint }}>Ambiente {ambient}</Block>}
    </div>
    {adjust && <>
      <Block bounds={layout.minus} label="Bajar consigna" style={{ background: tone.button }} onClick={() => offset(-1)}>-</Block>
      <Block bounds={layout.plus} label="Subir consigna" style={{ background: tone.button }} onClick={() => offset(1)}>+</Block>
    </>}
    {ready && <div className={styles.controls} style={{ ...rect(layout.options), background: tone.controls }}>
      <Choices values={modes.filter((key) => key !== 'off')} selected={mode} top={21} name="Modo" onSelect={changeMode} tint={tint} images={images} />
      <Choices values={fans} selected={enabled ? fan : null} top={202} name="Ventilador" tint={tint}
        onSelect={enabled ? (value) => onAction({ type: 'fan_mode', value }) : undefined} />
    </div>}
  </div>
}
