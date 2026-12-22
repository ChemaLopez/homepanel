import { useEffect, useState } from 'react'
import { reconcile } from '@homepanel/schema/domain/panel.ts'
import type { Discovery, ConnectionInfo } from '@homepanel/schema/domain/api.ts'
import { DevicePicker } from './devices/DevicePicker'
import { TaskListPicker } from './tasks/TaskListPicker'
import { api, note } from './api'
import { useEditor } from './store/editor'

export function Inventory({ live, refresh }: { live?: Discovery; refresh: (d: Discovery) => void }) {
  const { doc, inventory } = useEditor()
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
            setStatus('Conectado · ' + data.catalog.length + ' entidades')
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
      <p>{status}</p>
      <TaskListPicker
        lists={live?.catalog.filter((e) => e.domain === 'todo')}
        selected={doc.selection.todo}
        onChange={(todo, todoKey) => todo && inventory({ ...doc.selection, todo, todoKey })}
      />
      <p>
        Selecciona las entidades antes de añadirlas al lienzo. Al quitarlas se eliminan también sus
        componentes. Puedes deshacer los cambios.
      </p>
      <DevicePicker
        key={live ? 'connected' : 'saved'}
        config={doc.selection}
        catalog={live?.catalog.filter((e) => e.domain !== 'todo')}
        onChange={inventory}
      />
    </>
  )
}
