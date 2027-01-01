import type { CSSProperties, ReactNode } from 'react'
import { detailColors as tone } from './panel-contract.ts'
import styles from './detail-controls.module.css'

export type Rect = readonly [number, number, number, number]
export const rect = ([left, top, width, height]: Rect): CSSProperties => ({ position: 'absolute', left, top, width, height })

export function Block({ bounds, children, onClick, style, label, active }: {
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

export function DetailPower({ bounds, on, images, onClick }: {
  bounds: Rect
  on: boolean
  images: Record<string, string>
  onClick: () => void
}) {
  return <button type="button" className={styles.power} role="switch" aria-label="Encendido" aria-checked={on}
    onClick={onClick} style={rect(bounds)}>
    <img alt="" src={images[on ? 'power_on' : 'power_off']} width={bounds[2]} height={bounds[3]} />
  </button>
}
