import { ClimateDetail } from '../climate/ClimateDetail'
import { useState } from 'react'
import { available } from '@homepanel/schema/domain/device.ts'
import type { PanelConfig } from '@homepanel/schema/domain/panel.ts'
import { rooms } from '@homepanel/schema/domain/room.ts'
import { RoomNavigation } from '../rooms/RoomNavigation'
import { cards, type DeviceCard as Card } from '@homepanel/schema/domain/card.ts'
import { sensitive } from '@homepanel/schema/domain/actuator.ts'
import { Confirmation, type Pending, type RequestAction } from '../devices/ActuatorControls'
import { CardDetail, DeviceCard, type Simulation } from '../devices/DeviceCard'
import { LightDetail } from '../devices/LightDetail'

const tabs = ['Inicio', 'Habitaciones', 'Tareas', 'Ajustes'] as const
type Tab = (typeof tabs)[number]
const pageSize = 4

export function Screen({
  config,
  renderHome,
  resetHome,
}: {
  config: PanelConfig
  renderHome: (
    config: PanelConfig,
    activate: (entity?: string, area?: string) => void,
  ) => React.ReactNode
  resetHome: () => void
}) {
  const [tab, setTab] = useState<Tab>('Inicio')
  const [room, setRoom] = useState(0)
  const [page, setPage] = useState(0)
  const [detail, open] = useState<string>()
  const [editor, adjust] = useState<string>()
  const [pending, confirm] = useState<Pending>()
  const [simulation, setSimulation] = useState<Record<string, Simulation>>({})
  const devices = config.devices.map((d) => {
    const simulated =
      d.state !== undefined
        ? {}
        : d.domain === 'climate'
          ? { state: d.modes.find((m) => m !== 'off') || 'off', fan_mode: d.fans[0] }
          : d.domain === 'light'
            ? { state: 'on', brightness: 204 }
            : d.domain === 'fan' || d.domain === 'switch'
              ? { state: 'off' }
              : d.domain === 'cover' || d.domain === 'valve'
                ? { state: 'closed', current_position: 0 }
                : {}
    return { ...d, ...simulated, ...simulation[d.id] }
  })
  const layout = cards({ ...config, devices })
  const groups = rooms(layout)
  const index = Math.min(room, Math.max(groups.length - 1, 0))
  const home = tab === 'Inicio'
  const list = groups[index]?.devices ?? []
  const pages = Math.max(1, Math.ceil(list.length / pageSize))
  const current = Math.min(page, pages - 1)
  const card = layout.find((c) => c.id === detail)
  const item = devices.find((d) => d.id === editor && available(d.state) && card?.controls.includes(d))
  const ambient = card?.readings.find((r) => r.kind === 'temperature')
  function show(c: Card) {
    open(c.id)
    const d = c.controls[0]
    if (
      c.readings.length === 1 &&
      d &&
      available(d.state) &&
      (d.domain === 'climate' || (d.domain === 'light' && d.controls.length))
    )
      adjust(d.id)
  }
  function back() {
    adjust(undefined)
    if (card?.readings.length === 1) open(undefined)
  }
  const request: RequestAction = (device, key, patch, value) => {
    if (!available(device.state) || !device.controls.includes(key)) return
    if (sensitive(device) && !key.startsWith('stop_')) {
      open(layout.find((c) => c.controls.includes(device))?.id)
      confirm({ device, key, patch, value })
    } else change(device.id, patch)
  }
  function navigate(next: Tab, r = index) {
    confirm(undefined)
    adjust(undefined)
    if (next === 'Inicio') resetHome()
    setTab(next)
    setRoom(r)
    setPage(0)
    open(undefined)
  }
  function change(id: string, patch: Simulation) {
    setSimulation((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))
  }
  return (
    <div className="frame">
      <div className="screen">
        <div className="top">
          <b>HomePanel</b>
          <span>{new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</span>
          <span>Vista local</span>
        </div>
        {tab === 'Tareas' || tab === 'Ajustes' ? (
          <div className="empty">
            {tab === 'Tareas' ? config.todo || 'Sin lista' : 'Waveshare 7B · ESPHome'}
          </div>
        ) : pending && card?.controls.some((d) => d.id === pending.device.id && available(d.state)) ? (
          <Confirmation
            pending={pending}
            close={() => confirm(undefined)}
            change={(patch) => change(pending.device.id, patch)}
          />
        ) : item?.domain === 'climate' ? (
          <ClimateDetail
            key={item.id}
            device={{
              ...item,
              current_temperature:
                ambient?.entity.domain === 'sensor'
                  ? available(ambient.entity.state) && Number.isFinite(Number(ambient.entity.state))
                    ? Number(ambient.entity.state)
                    : null
                  : card?.readings.some(
                        (r) => r.entity === item && r.attribute === 'current_temperature',
                      )
                    ? item.current_temperature
                    : null,
            }}
            onClose={back}
            onChange={(values) => change(item.id, values)}
          />
        ) : item?.domain === 'light' ? (
          <LightDetail
            key={item.id}
            light={item}
            onClose={back}
            onChange={(values) => change(item.id, values)}
          />
        ) : card ? (
          <CardDetail
            key={card.id}
            card={card}
            request={request}
            change={change}
            close={() => open(undefined)}
            adjust={adjust}
          />
        ) : home ? (
          renderHome({ ...config, devices }, (entity, area) => {
            if (entity?.startsWith('todo.')) return navigate('Tareas')
            const target = layout.find((c) => c.device.entities.some((d) => d.id === entity))
            navigate(
              'Habitaciones',
              Math.max(
                0,
                groups.findIndex((g) => g.id === (area ?? target?.areaId)),
              ),
            )
            if (target) show(target)
          })
        ) : (
          <div className="body">
            <RoomNavigation
              rooms={groups}
              current={index}
              onSelect={(i) => navigate('Habitaciones', i)}
            />
            <div className="grid">
              <div className="row">
                <button disabled={!current} onClick={() => setPage(current - 1)}>
                  ‹
                </button>
                <span>
                  {groups[index]?.name || 'Sin habitaciones'}　{current + 1} / {pages}
                </span>
                <button disabled={current === pages - 1} onClick={() => setPage(current + 1)}>
                  ›
                </button>
              </div>
              {!list.length && <div className="tile blank">Sin dispositivos</div>}
              {list.slice(pageSize * current, pageSize * (current + 1)).map((d) => (
                <DeviceCard
                  key={d.id}
                  card={d}
                  request={request}
                  change={change}
                  onOpen={() => show(d)}
                />
              ))}
            </div>
          </div>
        )}
        <nav>
          {tabs.map((t) => (
            <button key={t} className={tab === t ? 'lit' : ''} onClick={() => navigate(t)}>
              {t}
            </button>
          ))}
        </nav>
      </div>
    </div>
  )
}
