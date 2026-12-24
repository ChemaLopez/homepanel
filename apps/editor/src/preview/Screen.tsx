import { Settings, Tasks, type Task } from './Utilities'
import { useState } from 'react'
import { NativePanel } from './NativePanel'
import type { PanelDocument } from '@homepanel/schema'
import type { PanelConfig } from '@homepanel/schema/domain/panel.ts'

const tabs = ['Inicio', 'Habitaciones', 'Tareas', 'Ajustes'] as const
export type Tab = (typeof tabs)[number]
export function Header({ example = false, offline = false }) {
  const now = new Date()
  const date = now.toLocaleDateString('es', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const time = now.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })
  return (
    <div className="top">
      <b>HomePanel</b>
      <span>{date + '     ' + time}</span>
      <span>
        {offline ? 'WiFi OK    ·    Sin HA' : example ? 'WiFi OK    ·    HA OK' : 'Vista local'}
      </span>
    </div>
  )
}

export function Screen({
  config,
  doc,
  page,
  example,
  initialTab = 'Inicio',
  initialDetail,
  roomSlots,
  offline = false,
}: {
  config: PanelConfig
  initialTab?: Tab | undefined
  roomSlots?: number | undefined
  initialDetail?: string | undefined
  example: boolean
  offline?: boolean
  doc: PanelDocument
  page: string
}) {
  const [tasks, setTasks] = useState<Task[]>(() =>
    example
      ? ['Regar las plantas', 'Comprar café', 'Cambiar las sábanas'].map((title) => ({
          title,
          done: false,
        }))
      : [],
  )
  const [visit, refresh] = useState(0)
  const [tab, setTab] = useState<Tab>(initialTab)
  const [generation, restart] = useState(0)
  function navigate(next: Tab) {
    refresh((n) => n + 1)
    setTab(next)
  }
  return (
    <div className="frame">
      <div className="screen">
        <Header example={example} offline={offline} />
        <div hidden={tab === 'Tareas' || tab === 'Ajustes'}>
          <NativePanel
            key={generation}
            doc={doc}
            config={config}
            page={page}
            tab={tabs.indexOf(tab)}
            roomSlots={roomSlots}
            initialDetail={initialDetail}
            visit={visit}
            offline={offline}
            pending={tasks.filter((t) => !t.done).length}
            onTab={(i) => setTab(tabs[i]!)}
          />
        </div>
        {tab === 'Tareas' && (
          <Tasks key={visit} tasks={tasks} update={setTasks} offline={offline} />
        )}
        {tab === 'Ajustes' && (
          <Settings
            key={visit}
            restart={() => {
              restart((n) => n + 1)
              navigate('Inicio')
            }}
          />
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
