import { Settings, Tasks, type Task } from './Utilities'
import { ClimateDetail } from '../climate/ClimateDetail'
import { drawer } from '@homepanel/schema'
import { useState, useEffect } from 'react'
import { available } from '@homepanel/schema/domain/device.ts'
import type { PanelConfig } from '@homepanel/schema/domain/panel.ts'
import { rooms } from '@homepanel/schema/domain/room.ts'
import { RoomNavigation, RoomTabs } from '../rooms/RoomNavigation'
import { cards, simpleSwitch, type DeviceCard as Card } from '@homepanel/schema/domain/card.ts'
import { sensitive } from '@homepanel/schema/domain/actuator.ts'
import { Confirmation, type Pending, type RequestAction } from '../devices/ActuatorControls'
import { CardDetail, DeviceCard, MinimalCard, type Simulation } from '../devices/DeviceCard'
import { LightDetail } from '../devices/LightDetail'

const tabs = ['Inicio', 'Habitaciones', 'Tareas', 'Ajustes'] as const
type Tab = (typeof tabs)[number]
const pageSize = 4
function direct(c: Card) {
  const first = c.controls[0]
  const ambient = c.readings.find((r) => r.kind === 'temperature' && r.entity.domain === 'sensor')
  return (
    c.readings.length === 1 ||
    (first?.domain === 'climate' &&
      c.readings.every(
        (r) =>
          r === ambient ||
          (r.entity === first && (!r.attribute || r.attribute === 'current_temperature')),
      ))
  )
}

export function Header({ demo = false, offline = false }) {
  const now = new Date()
  const date = now.toLocaleDateString('es', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const time = now.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })
  return (
    <div className="top">
      <b>HomePanel</b>
      <span>{date + '     ' + time}</span>
      <span>
        {offline ? 'WiFi OK    ·    Sin HA' : demo ? 'WiFi OK    ·    HA OK' : 'Vista local'}
      </span>
    </div>
  )
}

export function Screen({
  config,
  renderHome,
  resetHome,
  demo,
  minimal,
  offline = false,
}: {
  config: PanelConfig
  minimal: boolean
  demo: boolean
  offline?: boolean
  renderHome: (
    config: PanelConfig,
    activate: (entity?: string, area?: string) => void,
    pending?: number,
  ) => React.ReactNode
  resetHome: () => void
}) {
  const [tasks, setTasks] = useState<Task[]>(() =>
    demo
      ? ['Regar las plantas', 'Comprar café', 'Cambiar las sábanas'].map((title) => ({
          title,
          done: false,
        }))
      : [],
  )
  const [visit, refresh] = useState(0)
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
    return { ...d, ...simulated, ...simulation[d.id], ...(offline ? { state: 'unavailable' } : {}) }
  })
  const layout = cards({ ...config, devices })
  const groups = rooms(layout)
  const index = Math.min(room, Math.max(groups.length - 1, 0))
  const home = tab === 'Inicio'
  const list = groups[index]?.devices ?? []
  const pages = Math.max(1, Math.ceil(list.length / pageSize))
  const current = Math.min(page, pages - 1)
  const card = layout.find((c) => c.id === detail)
  const item = devices.find(
    (d) => d.id === editor && available(d.state) && card?.controls.includes(d),
  )
  const visible = list.slice(pageSize * current, pageSize * (current + 1))
  const wide = item
    ? item.domain === 'climate' || item.controls.some((k) => k !== 'brightness')
    : card && card.readings.length > 1
  function dismiss() {
    confirm(undefined)
    adjust(undefined)
    open(undefined)
  }
  useEffect(() => {
    if (!card || !minimal) return
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') dismiss()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [card?.id, minimal])
  useEffect(() => {
    if (offline) confirm(undefined)
  }, [offline])
  const ambient = card?.readings.find((r) => r.kind === 'temperature')
  function show(c: Card) {
    if (minimal && (!c.controls.length || simpleSwitch(c))) return
    open(c.id)
    const d = c.controls[0]
    if (
      (minimal ? direct(c) : c.readings.length === 1) &&
      d &&
      available(d.state) &&
      (d.domain === 'climate' || (d.domain === 'light' && d.controls.length))
    )
      adjust(d.id)
  }
  function back() {
    adjust(undefined)
    if (card && (minimal ? direct(card) : card.readings.length === 1)) open(undefined)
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
    refresh((n) => n + 1)
    setTab(next)
    setRoom(r)
    setPage(0)
    open(undefined)
  }
  function change(id: string, patch: Simulation) {
    setSimulation((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))
  }
  const detailView =
    pending && card?.controls.some((d) => d.id === pending.device.id && available(d.state)) ? (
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
        minimal={minimal}
        key={card.id}
        card={card}
        request={request}
        change={change}
        close={dismiss}
        adjust={adjust}
      />
    ) : null
  return (
    <div className="frame">
      <div className="screen">
        <Header demo={demo} offline={offline} />
        {tab === 'Tareas' ? (
          <Tasks key={visit} tasks={tasks} update={setTasks} offline={offline} />
        ) : tab === 'Ajustes' ? (
          <Settings
            key={visit}
            restart={() => {
              setSimulation({})
              navigate('Inicio')
            }}
          />
        ) : card && !minimal ? (
          detailView
        ) : (
          <div className="panel-content" inert={!!card}>
            {home ? (
              renderHome(
                { ...config, devices },
                (entity, area) => {
                  if (entity?.startsWith('todo.')) return navigate('Tareas')
                  const target = layout.find((c) => c.device.entities.some((d) => d.id === entity))
                  const outlet = minimal && target && simpleSwitch(target)
                  if (outlet && available(outlet.state))
                    return change(outlet.id, { state: outlet.state === 'on' ? 'off' : 'on' })
                  if (area || !minimal)
                    navigate(
                      'Habitaciones',
                      Math.max(
                        0,
                        groups.findIndex((g) => g.id === (area ?? target?.areaId)),
                      ),
                    )
                  if (target) show(target)
                },
                offline ? undefined : tasks.filter((t) => !t.done).length,
              )
            ) : minimal ? (
              <div className="room-page">
                <RoomTabs
                  rooms={groups}
                  current={index}
                  onSelect={(i) => navigate('Habitaciones', i)}
                  page={current}
                  pages={pages}
                  onPage={setPage}
                />
                {!visible.length && <div className="empty">Sin dispositivos</div>}
                {visible.map((d, i) => (
                  <MinimalCard
                    key={d.id}
                    card={d}
                    position={i}
                    count={visible.length}
                    offline={offline}
                    request={request}
                    change={change}
                    onOpen={() => show(d)}
                  />
                ))}
              </div>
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
          </div>
        )}
        {minimal && card && (
          <div className="drawer-shade">
            <button className="dismiss" aria-label="Cerrar detalle" onClick={dismiss} />
            <div
              className={'drawer ' + (wide ? 'wide' : 'compact')}
              style={{ width: wide ? drawer.wide : drawer.compact }}
              role="dialog"
              aria-label={card.name}
            >
              {detailView}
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
