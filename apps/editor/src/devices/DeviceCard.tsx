import { panelFonts, roomAppearance } from '@homepanel/schema'
import { pictureUrl } from '../preview/icons'
import { useState } from 'react'
import type { ClimateValues } from '@homepanel/schema/domain/climate.ts'
import { actuator, type ActuatorValues } from '@homepanel/schema/domain/actuator.ts'
import {
  cardIcons,
  cardLabels,
  detailReadings,
  minimalSummary,
  readingValue,
  simpleSwitch,
  summary,
  type DeviceCard as Card,
} from '@homepanel/schema/domain/card.ts'
import { available, title, type Device, type LightValues } from '@homepanel/schema/domain/device.ts'
import { PowerSwitch } from './PowerSwitch'
import { ActuatorControls, TravelButtons, type RequestAction } from './ActuatorControls'
import './card.css'

export type Simulation = LightValues & ClimateValues & ActuatorValues & { state?: string }
export type Simulate = (values: Simulation) => void

interface Props {
  card: Card
  change: (id: string, patch: Simulation) => void
  request: RequestAction
}

function Power({ device: d, change }: { device: Device; change: Simulate }) {
  const on = d.state === 'on'
  if (
    !available(d.state) ||
    !(
      d.domain === 'light' ||
      d.domain === 'switch' ||
      (d.domain === 'fan' && d.controls.includes(on ? 'turn_off' : 'turn_on'))
    )
  )
    return null
  return (
    <PowerSwitch name={title(d)} on={on} onToggle={() => change({ state: on ? 'off' : 'on' })} />
  )
}

export function DeviceCard({ card, change, request, onOpen }: Props & { onOpen: () => void }) {
  const d = card.controls.length === 1 ? card.controls[0] : undefined
  const value = summary(card)
  const status =
    d?.domain === 'climate' && available(d.state)
      ? readingValue(card.readings.find((r) => r.entity === d && !r.attribute)!)
      : undefined
  return (
    <div className="tile">
      <button className="card-face" onClick={onOpen}>
        <i aria-hidden>{cardIcons[card.kind]}</i>
        <b>{card.name}</b>
        <span>{value}</span>
        <em>{status && status !== value ? status : cardLabels[card.kind]} · Detalle &gt;</em>
      </button>
      {d && <Power device={d} change={(patch) => change(d.id, patch)} />}
      {d && available(d.state) && (d.domain === 'cover' || d.domain === 'valve') && (
        <TravelButtons device={d} request={request} />
      )}
    </div>
  )
}

export function MinimalCard({
  card,
  change,
  request,
  onOpen,
  position,
  count,
  offline,
}: Props & { onOpen: () => void; position: number; count: number; offline: boolean }) {
  const d = card.controls.length === 1 ? card.controls[0] : undefined
  const actionable = card.controls.length > 0 && !simpleSwitch(card)
  const Face = actionable ? 'button' : 'div'
  const value = offline
    ? 'Sin conexión'
    : d?.domain === 'cover' && available(d.state) && d.current_position != null
      ? d.current_position + ' %'
      : minimalSummary(card)
  const { bounds, background, accent, ink, picture, illustrated, panels } = roomAppearance(
    card,
    position,
    count,
  )
  if (panels.length)
    return (
      <div className="ambient-pair" role="group" aria-label={card.name} style={bounds}>
        {panels.map((p) => {
          const text = offline ? 'Sin conexión' : readingValue(p.reading)
          const numeric = /^[0-9., °CF%-]+$/.test(text)
          const size = numeric ? panelFonts.digits : p.textWidth < 220 ? panelFonts.body : panelFonts.value
          return (
            <div className="piece" key={p.reading.id} style={{ ...p.bounds, background: p.background }}>
              <img alt="" src={pictureUrl(p.picture)} width={p.iconSize} height={p.iconSize}
                style={{ left: p.iconX, top: p.iconY }} />
              <span style={{ left: p.left, top: p.titleY }}>{p.title}</span>
              <span style={{ left: p.left, top: p.valueY, width: p.textWidth, fontSize: size,
                lineHeight: numeric ? '68px' : '42px', color: '#102B33' }}>{text}</span>
            </div>
          )
        })}
      </div>
    )
  const big = /^[0-9., °CF%-]+$/.test(value)
  const status =
    d?.domain === 'climate' && available(d.state)
      ? readingValue(card.readings.find((r) => r.entity === d && !r.attribute)!)
      : undefined
  return (
    <div
      className={
        'tile' + (illustrated ? ' illustrated' : '') + (bounds.height > 200 ? ' tall' : '')
      }
      style={{ ...bounds, background, color: ink }}
    >
      <Face className="card-face" onClick={actionable ? onOpen : undefined}>
        {picture ? (
          <img alt="" src={pictureUrl(picture)} />
        ) : (
          <i aria-hidden style={{ color: accent }}>
            {cardIcons[card.kind]}
          </i>
        )}
        <b>{card.name}</b>
        <span className={big ? 'numeric' : ''} style={{ color: accent }}>
          {value}
        </span>
        {actionable && (
          <em>{status && status !== value ? status : cardLabels[card.kind]} · Detalle &gt;</em>
        )}
      </Face>
      {d && <Power device={d} change={(patch) => change(d.id, patch)} />}
      {d && available(d.state) && (d.domain === 'cover' || d.domain === 'valve') && (
        <TravelButtons device={d} request={request} />
      )}
    </div>
  )
}

export function CardDetail({
  minimal = false,
  card,
  change,
  request,
  adjust,
  close,
}: Props & { minimal?: boolean; adjust: (id: string) => void; close: () => void }) {
  const [selected, select] = useState('')
  const [page, setPage] = useState(0)
  const { control: d, focus, rows } = detailReadings(card, selected)
  const { background, ink } = roomAppearance(card, 0, 1)
  const pages = Math.max(1, Math.ceil(rows.length / 5))
  const index = Math.min(page, pages - 1)
  return (
    <div className="light-detail card-detail">
      <div className="light-header">
        <button className="light-back" aria-label="Volver" onClick={close}>
          ‹
        </button>
        <b>{card.name}</b>
        {pages > 1 && (
          <>
            <button disabled={!index} onClick={() => setPage(index - 1)}>
              ‹
            </button>
            <span>
              {index + 1} / {pages}
            </span>
            <button disabled={index + 1 === pages} onClick={() => setPage(index + 1)}>
              ›
            </button>
          </>
        )}
      </div>
      <div className="card-body">
        <div className={d ? 'card-controls' : 'card-controls measurement'} key={d?.id}>
          <div className="focus-reading" style={minimal ? { background, color: ink } : undefined}>
            <b>{focus.name}</b>
            <span>{readingValue(focus)}</span>
          </div>
          {d && available(d.state) && (
            <>
              <Power device={d} change={(patch) => change(d.id, patch)} />
              {actuator(d) && (
                <ActuatorControls
                  device={d}
                  request={request}
                  change={(patch) => change(d.id, patch)}
                />
              )}
              {(d.domain === 'climate' || (d.domain === 'light' && !!d.controls.length)) && (
                <button onClick={() => adjust(d.id)}>Ajustar ›</button>
              )}
            </>
          )}
        </div>
        <div className="card-list">
          {rows.slice(index * 5, index * 5 + 5).map((r) => {
            const control = !r.attribute && card.controls.includes(r.entity)
            return (
              <button key={r.id} disabled={!control} onClick={() => select(r.id)}>
                <b>{r.name}</b>
                <span>
                  {readingValue(r)}
                  {control ? '   >' : ''}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
