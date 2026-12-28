import { useEffect, useState } from 'react'
import { reconcile } from '@homepanel/schema/domain/panel.ts'
import type { Discovery, ConnectionInfo } from '@homepanel/schema/domain/api.ts'
import { DevicePicker } from './devices/DevicePicker'
import { TaskListPicker } from './tasks/TaskListPicker'
import { api, note } from '../api-client/api'
import { useEditor } from './store/editor'

export function Inventory({
  live,
  refresh,
}: {
  live?: Discovery
  refresh: (d: Discovery) => void
}) {
  const { doc, inventory } = useEditor()
  const devices = live?.catalog.filter((d) => d.domain !== 'todo')
  const selection = live ? reconcile(doc.selection, live.catalog, live.excluded) : doc.selection
  const [url, setUrl] = useState(''),
    [token, setToken] = useState(''),
    [saved, setSaved] = useState(false)
  const [status, setStatus] = useState('')
  useEffect(() => {
    api<ConnectionInfo>('ha/connection')
      .then((info) => {
        setUrl(info.url)
        setSaved(info.hasToken)
      })
      .catch((e) => setStatus(note(e)))
  }, [])
  return (
    <>
      <h2>Home Assistant</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setStatus('Conectando…')
          try {
            const data = await api<Discovery>('ha/connect', { url, token })
            refresh(data)
            inventory(reconcile(useEditor.getState().doc.selection, data.catalog, data.excluded))
            setToken('')
            setStatus('')
          } catch (error) {
            setStatus(note(error))
          }
        }}
      >
        <input
          aria-label="URL"
          type="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <input
          type="password"
          aria-label="Token"
          placeholder={saved ? 'Token del servidor' : 'Token'}
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
        <button>Descubrir</button>
      </form>
      {status && <p role="status">{status}</p>}
      {devices && live && (
        <details>
          <summary>
            {new Set(devices.map((d) => d.deviceId ?? d.id)).size} equipos detectados ·{' '}
            {devices.length} entidades compatibles
          </summary>
          <p>
            Cada equipo se agrupa por estancia. Las listas de tareas se muestran aparte. Hay{' '}
            {live.summary.diagnostic} entidades de diagnóstico que puedes elegir individualmente.
          </p>
          <p>
            Registro de Home Assistant · {live.summary.hidden} entidades ocultas y{' '}
            {live.summary.disabled} deshabilitadas. Estados de dominios sin soporte ·{' '}
            {live.summary.unsupported}.
          </p>
        </details>
      )}
      <TaskListPicker
        lists={live?.catalog.filter((e) => e.domain === 'todo')}
        selected={selection.todo}
        onChange={(todo, todoKey) => todo && inventory({ ...selection, todo, todoKey })}
      />
      <p>
        Selecciona las entidades antes de añadirlas al lienzo. Al quitarlas se eliminan también sus
        componentes. Puedes deshacer los cambios.
      </p>
      <DevicePicker
        key={live ? 'connected' : 'saved'}
        config={selection}
        catalog={devices}
        onChange={inventory}
      />
    </>
  )
}
