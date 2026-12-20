import { ClimateDetail } from '../climate/ClimateDetail'
import type { Climate } from '../../domain/climate.ts'
import { useEffect, useRef, useState } from 'react'
import { available, type Light } from '../../domain/device.ts'
import type { PanelConfig } from '../../domain/panel.ts'
import { rooms } from '../../domain/room.ts'
import { RoomNavigation } from '../rooms/RoomNavigation'
import { DeviceCard, type Simulation } from '../devices/DeviceCard'
import { LightDetail } from '../devices/LightDetail'

const tabs = ['Inicio', 'Habitaciones', 'Tareas', 'Ajustes'] as const
type Tab = (typeof tabs)[number]
const pageSize = 4

const demoLight: Light = {
  id: 'light.demo',
  domain: 'light',
  name: 'Luz del salón',
  area: 'Salón',
  areaId: 'salon',
  state: 'on',
  favorite: true,
  controls: ['brightness', 'rgb_color', 'color_temp_kelvin'],
  brightness: 204,
  rgb_color: [255, 145, 54],
  effects: [],
  min: 2000,
  max: 6500,
}

const demoClimate: Climate = {
  id: 'climate.demo',
  domain: 'climate',
  name: 'Aire del salón',
  area: 'Salón',
  areaId: 'salon',
  state: 'cool',
  favorite: true,
  controls: ['temperature', 'hvac_mode', 'fan_mode'],
  modes: ['cool', 'heat', 'auto', 'dry', 'fan_only', 'off'],
  fans: ['auto', 'low', 'medium', 'high'],
  current_temperature: 24.5,
  temperature: 22,
  unit: '°C',
  hvac_action: 'cooling',
  fan_mode: 'auto',
  min: 16,
  max: 30,
  step: 0.5,
}
function demoDevice() {
  return location.hash === '#clima' ? demoClimate : location.hash === '#luces' ? demoLight : null
}

export function PanelPreview({ config }: { config: PanelConfig }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [demo, setDemo] = useState(demoDevice)
  useEffect(() => {
    function route() {
      setDemo(demoDevice())
    }
    window.addEventListener('hashchange', route)
    return () => window.removeEventListener('hashchange', route)
  }, [])
  useEffect(() => {
    if (demo) dialog.current?.showModal()
    else dialog.current?.close()
  }, [demo])
  function closeDemo() {
    history.replaceState(null, '', location.pathname + location.search)
    setDemo(null)
  }
  const heading = demo === demoClimate ? 'Simulación de climatización' : 'Simulación de iluminación'
  return (
    <section className="preview">
      <div className="row">
        <h2>Vista previa</h2>
        <div className="row">
          <a className="try-light" href="#luces">
            Probar RGB ↗
          </a>
          <a className="try-light" href="#clima">
            Probar clima ↗
          </a>
        </div>
      </div>
      <Screen config={config} />
      <p>
        Simulación de 1024 × 600. Toca una luz o un climatizador para ajustarlo. Los cambios de la vista
        previa no se envían a Home Assistant.
      </p>
      <dialog ref={dialog} className="light-demo" aria-label={heading} onCancel={closeDemo}>
        <div className="row">
          <h2>{heading}</h2>
          <button onClick={closeDemo}>Cerrar</button>
        </div>
        {demo && <Screen config={{ ...config, devices: [demo] }} key={demo.id} initial={demo.id} />}
        <p>
          {demo === demoClimate
            ? 'Elige el modo, ajusta la temperatura y prueba el ventilador.'
            : 'Arrastra por la rueda o ajusta los canales RGB.'}{' '}
          Esta simulación solo existe en el navegador.
        </p>
      </dialog>
    </section>
  )
}

function Screen({ config, initial }: { config: PanelConfig; initial?: string }) {
  const [tab, setTab] = useState<Tab>('Habitaciones')
  const [room, setRoom] = useState(0)
  const [page, setPage] = useState(0)
  const [detail, open] = useState<string | undefined>(initial)
  const [simulation, setSimulation] = useState<Record<string, Simulation>>({})
  const devices = config.devices.map((d) =>
    d.domain === 'climate' && d.state === undefined
      ? { ...d, state: d.modes.find((m) => m !== 'off') || 'off', fan_mode: d.fans[0] }
      : d.domain === 'light' && d.state === undefined && d.controls.length
        ? { ...d, state: 'on', brightness: 204 }
        : d,
  )
  const groups = rooms(devices)
  const index = Math.min(room, Math.max(groups.length - 1, 0))
  const home = tab === 'Inicio'
  const list = home
    ? groups.flatMap((r) => r.devices).filter((d) => d.favorite)
    : (groups[index]?.devices ?? [])
  const pages = Math.max(1, Math.ceil(list.length / pageSize))
  const current = Math.min(page, pages - 1)
  const item = devices.find((d) => d.id === detail && available(d.state) && d.controls.length)
  function navigate(next: Tab, r = index) {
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
        ) : item?.domain === 'climate' ? (
          <ClimateDetail
            key={item.id}
            device={{ ...item, ...simulation[item.id] }}
            onClose={() => open(undefined)}
            onChange={(values) => change(item.id, values)}
          />
        ) : item?.domain === 'light' ? (
          <LightDetail
            key={item.id}
            light={{ ...item, ...simulation[item.id] }}
            onClose={() => open(undefined)}
            onChange={(values) => change(item.id, values)}
          />
        ) : (
          <div className="body">
            <RoomNavigation
              rooms={groups}
              current={index}
              home={home}
              onSelect={(i) => navigate('Habitaciones', i)}
            />
            <div className="grid">
              <div className="row">
                <button disabled={!current} onClick={() => setPage(current - 1)}>
                  ‹
                </button>
                {home ? 'Favoritos' : groups[index]?.name} · {current + 1} / {pages}
                <button disabled={current === pages - 1} onClick={() => setPage(current + 1)}>
                  ›
                </button>
              </div>
              {!list.length && (
                <div className="empty">
                  {home ? 'Marca favoritos con la estrella' : 'Selecciona dispositivos'}
                </div>
              )}
              {list.slice(pageSize * current, pageSize * (current + 1)).map((d) => (
                <DeviceCard
                  key={d.id}
                  device={{ ...d, ...simulation[d.id] }}
                  onOpen={() => open(d.id)}
                  onChange={(values) => change(d.id, values)}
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
