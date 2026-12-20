import { useEffect, useState } from 'react'
import { reconcile, type Catalog, type PanelConfig } from '../domain/panel.ts'
import { discover, getConfig, save } from './api'
import type { Credentials, ConfigResponse, SaveMode, Report } from '../domain/api.ts'
import { ConnectionForm } from './home-assistant/ConnectionForm'
import { DevicePicker } from './devices/DevicePicker'
import { PanelPreview } from './panel/PanelPreview'
import { SavePanel } from './panel/SavePanel'
import { TaskListPicker } from './tasks/TaskListPicker'

export function App() {
  const [config, setConfig] = useState<PanelConfig>()
  const [history, setHistory] = useState<ConfigResponse>()
  const [catalog, setCatalog] = useState<Catalog>()
  const [revision, setRevision] = useState(0)
  const [message, notify] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, warn] = useState('')

  async function run(operation: () => Promise<void>) {
    setBusy(true)
    warn('')
    notify('')
    try {
      await operation()
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Error del configurador')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    run(async () => {
      const data = await getConfig()
      setConfig(data.config)
      setHistory(data)
    })
  }, [])
  if (!config || !history) return <p>{error || 'Cargando…'}</p>

  const connect = (credentials: Credentials) =>
    run(async () => {
      notify('Leyendo Home Assistant…')
      const data = await discover(credentials)
      setCatalog(data)
      setConfig(reconcile(config, data))
      setRevision((n) => n + 1)
      notify('Inventario actualizado · ' + data.length + ' entidades compatibles')
    })
  function restore(snapshot: PanelConfig) {
    setConfig(catalog ? reconcile(snapshot, catalog) : snapshot)
    setRevision((n) => n + 1)
    notify('Configuración recuperada en el editor')
    warn('')
  }
  const persist = (mode: SaveMode, report?: Report) =>
    run(async () => {
      const updated = await save(mode, config, (message, kind) => {
        if (kind !== 'log') notify(message)
        report?.(message, kind)
      })
      setHistory(updated)
    })

  return (
    <main>
      <header className="row">
        <h1>
          <span>⌂</span> HomePanel
        </h1>
        <small>Waveshare 7B</small>
      </header>
      <fieldset disabled={busy}>
        <ConnectionForm defaults={history.connection} discovered={!!catalog} onConnect={connect} />
        <div className="columns" key={revision}>
          <DevicePicker
            selected={config.devices}
            catalog={catalog?.filter((d) => d.domain !== 'todo')}
            onChange={(devices) => setConfig({ ...config, devices })}
          />
          <aside>
            <PanelPreview config={config} />
            <TaskListPicker
              selected={config.todo}
              lists={catalog?.filter((d) => d.domain === 'todo')}
              onChange={(todo, todoKey) => setConfig({ ...config, todo, todoKey })}
            />
            <SavePanel
              busy={busy}
              history={history}
              error={error}
              message={message}
              onRestore={restore}
              onSave={persist}
            />
          </aside>
        </div>
      </fieldset>
    </main>
  )
}
