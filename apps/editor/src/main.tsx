import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { definitions, panelDocument, type Kind } from '@homepanel/schema'
import type { Discovery } from '@homepanel/schema/domain/api.ts'
import { Canvas } from './canvas/Canvas'
import { Inspector } from './inspector/Inspector'
import { Inventory } from './Inventory'
import { useEditor } from './store/editor'
import { Console } from './publishing/Console'
import { api, note, type Revision } from './api'
import './preview.css'
import './studio.css'
import { Demos } from './preview/Demos'

function App() {
  const { doc, page, past, future, travel, add, edit, note: status } = useEditor()
  const [live, refresh] = useState<Discovery>()
  const [zoom, setZoom] = useState(1),
    [fit, resize] = useState(0.75)
  const [ready, setReady] = useState(false),
    [simulate, preview] = useState(false)
  const [publish, toggle] = useState(false)
  const [history, list] = useState<{ revision: number; created: string }[]>([])
  const dialog = useRef<HTMLDialogElement>(null),
    stage = useRef<HTMLDivElement>(null)
  function message(note: string) {
    useEditor.setState({ note })
  }
  function revisions() {
    return api<typeof history>('designs/homepanel/revisions').then(list)
  }
  async function load(revision?: number) {
    const data = await api<Revision | null>(
      'designs/homepanel' + (revision ? '?revision=' + revision : ''),
    )
    if (data) {
      const doc = panelDocument.parse(data.document)
      if (revision) edit(doc, '', doc.homePage)
      else useEditor.setState({ doc, page: doc.homePage })
      message('Revisión ' + data.revision)
    }
    await revisions()
    setReady(true)
  }
  useEffect(() => {
    load().catch((e) => message(note(e)))
    const poll = () =>
      api<Discovery | null>('ha/inventory')
        .then((d) => refresh(d ?? undefined))
        .catch(() => refresh(undefined))
    poll()
    const timer = setInterval(poll, 5000)
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect
      resize(Math.max(0.3, Math.min(width / 1024, height / 600, 1)))
    })
    observer.observe(stage.current!)
    return () => {
      clearInterval(timer)
      observer.disconnect()
    }
  }, [])
  async function save() {
    const body = panelDocument.parse(doc)
    const data = await api<Revision>('designs/homepanel', body, 'PUT')
    if (useEditor.getState().doc === doc) message('Guardado · revisión ' + data.revision)
    await revisions()
    return data.revision
  }
  const config = {
    ...doc.selection,
    devices: doc.selection.devices.map((d) => {
      const current = live?.catalog.find((e) => e.id === d.id)
      return current && current.domain !== 'todo'
        ? { ...current, alias: d.alias, favorite: d.favorite }
        : { ...d, state: undefined }
    }),
  }
  const symbols = [
    'T',
    '◇',
    '◷',
    '↗',
    '⌂',
    '☑',
    '☼',
    '◉',
    '≡',
    '°',
    '%',
    '◌',
    '◑',
    '≈',
    '↕',
    '✣',
    '♦',
    '⊞',
  ]
  return (
    <div className="studio">
      <div className="toolbar">
        <strong>
          <i>⌂</i> HomePanel <span>Studio</span>
        </strong>
        <button disabled={!past.length || simulate} title="Deshacer" onClick={() => travel(true)}>
          ↶
        </button>
        <button disabled={!future.length || simulate} title="Rehacer" onClick={() => travel(false)}>
          ↷
        </button>
        <select
          aria-label="Historial"
          value=""
          disabled={simulate}
          onChange={(e) => load(Number(e.target.value)).catch((e) => message(note(e)))}
        >
          <option value="" disabled>
            Historial
          </option>
          {history.map((r) => (
            <option key={r.revision} value={r.revision}>
              #{r.revision} · {r.created} UTC
            </option>
          ))}
        </select>
        <div className="spacer" />
        <a className="demo-link" href="?demo=minimal" target="_blank" rel="noopener">
          Demos ↗
        </a>
        <button
          onClick={() => {
            preview(!simulate)
            useEditor.setState({ selected: undefined, page: doc.homePage })
          }}
        >
          {simulate ? 'Volver a editar' : '▷ Simular'}
        </button>
        <button disabled={!ready} onClick={() => save().catch((e) => message(note(e)))}>
          Guardar
        </button>
        <button disabled={!ready} className="primary" onClick={() => toggle(!publish)}>
          {publish ? 'Cerrar consola' : 'Publicar ↗'}
        </button>
      </div>
      <aside>
        <button
          className="inventory"
          disabled={simulate}
          onClick={() => dialog.current?.showModal()}
        >
          <span className={live ? 'online' : ''}>●</span> Inventario <span>↗</span>
        </button>
        <h3>Componentes</h3>
        {(Object.keys(definitions) as Kind[]).map((type, i) => (
          <button key={type} disabled={simulate} className="list" onClick={() => add(type)}>
            <i>{symbols[i]}</i>
            {definitions[type][0]}
          </button>
        ))}
      </aside>
      <div className="workspace">
        <div className="tabs">
          {doc.pages.map((p) => (
            <button
              key={p.id}
              disabled={simulate}
              className={p.id === page ? 'active' : ''}
              onClick={() => useEditor.setState({ page: p.id, selected: undefined })}
            >
              {p.name}
            </button>
          ))}
          <button
            title="Añadir página"
            disabled={simulate || doc.pages.length >= 64}
            onClick={() => {
              const id = crypto.randomUUID()
              edit(
                {
                  ...doc,
                  pages: [
                    ...doc.pages,
                    { id, name: 'Página ' + (doc.pages.length + 1), components: [] },
                  ],
                },
                '',
                id,
              )
            }}
          >
            ＋
          </button>
        </div>
        <div className="stage" ref={stage}>
          <Canvas scale={fit * zoom} config={config} simulate={simulate} />
        </div>
        <div className="foot">
          <span>Waveshare 7B　1024 × 600</span>
          <span role="status">{simulate ? 'Simulación local' : status}</span>
          <div>
            <button title="Alejar" onClick={() => setZoom(Math.max(0.5, zoom - 0.1))}>
              −
            </button>
            <button title="Ajustar" onClick={() => setZoom(1)}>
              {Math.round(fit * zoom * 100)}%
            </button>
            <button title="Acercar" onClick={() => setZoom(Math.min(2, zoom + 0.1))}>
              ＋
            </button>
          </div>
        </div>
      </div>
      <aside>
        <div hidden={!publish}>
          <Console save={save} />
        </div>
        {!publish &&
          (simulate ? (
            <>
              <h2>Simulación</h2>
              <p>Los controles solo cambian la vista local. Vuelve a editar para reiniciar.</p>
            </>
          ) : (
            <Inspector />
          ))}
      </aside>
      <dialog ref={dialog}>
        <button className="close" onClick={() => dialog.current?.close()}>
          Listo
        </button>
        <Inventory live={live} refresh={refresh} />
      </dialog>
    </div>
  )
}
const demo = new URLSearchParams(location.search).get('demo')
createRoot(document.getElementById('root')!).render(
  demo === 'minimal' || demo === 'control' ? <Demos initial={demo} /> : <App />,
)
