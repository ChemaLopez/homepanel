import { useState } from 'react'
import { actionLabels, type Actuator, type Action } from '@homepanel/schema/domain/actuator.ts'
import { title } from '@homepanel/schema/domain/device.ts'
import type { Simulation, Simulate } from './DeviceCard'

export type RequestAction = (d: Actuator, key: Action, patch: Simulation, value?: number) => void

export function TravelButtons({
  device: d,
  request,
  tilt = false,
}: {
  device: Actuator
  request: RequestAction
  tilt?: boolean
}) {
  const keys: Action[] = tilt
    ? ['open_cover_tilt', 'stop_cover_tilt', 'close_cover_tilt']
    : d.domain === 'cover'
      ? ['open_cover', 'stop_cover', 'close_cover']
      : ['open_valve', 'stop_valve', 'close_valve']
  if (!keys.some((k) => d.controls.includes(k))) return null
  return (
    <div className="travel">
      {keys.map((key, i) => {
        if (!d.controls.includes(key)) return null
        const position = i === 0 ? 100 : 0
        const patch =
          i === 1
            ? {}
            : tilt
              ? { current_tilt_position: position }
              : { state: i === 0 ? 'open' : 'closed', current_position: position }
        return (
          <button key={key} onClick={() => request(d, key, patch)}>
            {actionLabels[key]}
          </button>
        )
      })}
    </div>
  )
}

function Percent({
  label,
  value,
  step = 1,
  change,
}: {
  label: string
  value?: number | null
  step?: number
  change: (n: number) => void
}) {
  const [draft, setDraft] = useState<number>()
  function commit(n: number) {
    setDraft(undefined)
    change(Math.min(100, Math.round(Math.round(n / step) * step)))
  }
  return (
    <label className="percent">
      {label} · {draft ?? value ?? '—'} %
      <input
        type="range"
        min={0}
        max={100}
        value={draft ?? value ?? 0}
        onChange={(e) => setDraft(e.target.valueAsNumber)}
        onPointerUp={(e) => commit(e.currentTarget.valueAsNumber)}
        onPointerCancel={() => setDraft(undefined)}
        onKeyUp={(e) => {
          if (draft !== undefined) commit(e.currentTarget.valueAsNumber)
        }}
      />
    </label>
  )
}
export function ActuatorControls({
  device: d,
  request,
  change,
}: {
  device: Actuator
  request: RequestAction
  change: Simulate
}) {
  const has = (key: Action) => d.controls.includes(key)
  if (d.domain === 'fan')
    return (
      <>
        {has('set_percentage') && (
          <Percent
            label="Velocidad"
            value={d.percentage}
            step={d.percentageStep}
            change={(percentage) => change({ percentage, state: percentage ? 'on' : 'off' })}
          />
        )}
        {has('set_preset_mode') && d.presets.length > 0 && (
          <button onClick={() => change({
            preset_mode: d.presets[(d.presets.indexOf(d.preset_mode ?? '') + 1) % d.presets.length],
          })}>
            Modo　{d.preset_mode} &gt;
          </button>
        )}
        <div className="travel">
          {has('oscillate') && (
            <button onClick={() => change({ oscillating: !d.oscillating })}>
              Oscilar · {d.oscillating ? 'Sí' : 'No'}
            </button>
          )}
          {has('set_direction') && (
            <button
              onClick={() => change({ direction: d.direction === 'reverse' ? 'forward' : 'reverse' })}
            >
              {d.direction === 'reverse' ? 'Inverso' : 'Directo'}
            </button>
          )}
        </div>
      </>
    )
  const position = d.domain === 'cover' ? 'set_cover_position' : 'set_valve_position'
  return (
    <>
      <TravelButtons device={d} request={request} />
      {has(position) ? (
        <Percent
          label="Posición"
          value={d.current_position}
          change={(n) => request(d, position, { current_position: n, state: n ? 'open' : 'closed' }, n)}
        />
      ) : (
        d.current_position != null && <span>Posición · {d.current_position} %</span>
      )}
      <TravelButtons device={d} request={request} tilt />
      {has('set_cover_tilt_position') ? (
        <Percent
          label="Inclinación"
          value={d.current_tilt_position}
          change={(n) => request(d, 'set_cover_tilt_position', { current_tilt_position: n }, n)}
        />
      ) : (
        d.current_tilt_position != null && <span>Inclinación · {d.current_tilt_position} %</span>
      )}
    </>
  )
}

export interface Pending {
  device: Actuator
  key: Action
  patch: Simulation
  value?: number
}
export function Confirmation({
  pending,
  close,
  change,
}: {
  pending: Pending
  close: () => void
  change: Simulate
}) {
  const { device, key, patch, value } = pending
  const stop = key.includes('tilt')
    ? 'stop_cover_tilt'
    : device.domain === 'valve'
      ? 'stop_valve'
      : 'stop_cover'
  return (
    <div className="confirmation" role="alertdialog" aria-label="Confirmación">
      <strong>{title(device)}</strong>
      ¿Confirmar {actionLabels[key]}
      {value != null ? ' ' + value + ' %' : ''}?
      <div className="travel">
        <button onClick={close}>Cancelar</button>
        <button
          className="lit"
          onClick={() => {
            change(patch)
            close()
          }}
        >
          Confirmar
        </button>
        {device.controls.includes(stop) && <button onClick={close}>Parar</button>}
      </div>
    </div>
  )
}
