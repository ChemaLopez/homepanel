import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  previewSelection,
  definitions,
  panelDocument,
  upgradeHome,
  type Kind,
} from '@homepanel/schema'
import type { Discovery } from '@homepanel/schema/domain/api.ts'
import { Canvas } from './canvas/Canvas'
import { Inspector } from './inspector/Inspector'
import { Inventory } from './Inventory'
import { useEditor } from './store/editor'
import { Console } from './publishing/Console'
import { api, note, type Revision } from './api'
import './preview.css'
import './studio.css'
import './preview/minimal.css'
import { DesignSystem } from './preview/DesignSystem'

function App() {
  const { doc, page, past, future, travel, add, edit, note: status } = useEditor()
  const [live, refresh] = useState<Discovery>()
  const [zoom, setZoom] = useState(1),
    [fit, resize] = useState(0.75)
  const [ready, setReady] = useState(false),
    [simulate, preview] = useState(false)
  const [design, showDesign] = useState(false)
  const library = useRef<HTMLDialogElement>(null)
  const fresh = useRef(false)
  const saved = useRef<Revision | undefined>(undefined)
  const [publish, toggle] = useState(false)
  const [history, list] = useState<{ revision: number; created: string; published: boolean }[]>([])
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
    fresh.current = !data
    if (data) {
      const doc = panelDocument.parse(data.document)
      if (revision) {
        edit(doc, '', doc.homePage)
        message('Revisión ' + data.revision + ' recuperada · Sin guardar')
      } else {
        const next = upgradeHome(doc)
        saved.current = doc.homeStyle ? { revision: data.revision, document: doc } : undefined
        fresh.current = !doc.homeStyle && !doc.selection.devices.length
        useEditor.setState({ doc: next, page: next.homePage, past: next === doc ? [] : [doc] })
        message(next === doc ? 'Revisión ' + data.revision : 'Inicio actualizado · Sin guardar')
      }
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
    const body = panelDocument.parse({ ...doc, homeStyle: 'minimal' })
    const data = await api<Revision>('designs/homepanel', body, 'PUT')
    saved.current = { revision: data.revision, document: doc }
    fresh.current = false
    if (useEditor.getState().doc === doc) message('Guardado · revisión ' + data.revision)
    await revisions()
    return data.revision
  }
  const config = useMemo(
    () => previewSelection(doc.selection, live?.catalog),
    [doc.selection, live],
  )
  function generateHome(automatic: boolean) {
    const { doc, generateHome } = useEditor.getState()
    const home = doc.pages.find((p) => p.id === doc.homePage)!
    const hasTasks =
      doc.selection.todo !== 'todo.home' || !!live?.catalog.some((d) => d.id === doc.selection.todo)
    if (
      automatic &&
      (!fresh.current || home.components.length || (!doc.selection.devices.length && !hasTasks))
    )
      return
    if (!automatic && !confirm('¿Sustituir Inicio con la selección actual? Podrás deshacerlo.'))
      return
    fresh.current = false
    generateHome(hasTasks)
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
    '▤',
    '↔',
    '◉',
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
              #{r.revision} · {r.created} UTC{r.published ? ' · Última OTA' : ''}
            </option>
          ))}
        </select>
        <div className="spacer" />
        <button
          onClick={() => {
            showDesign(true)
            library.current?.showModal()
          }}
        >
          Sistema de diseño
        </button>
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
          disabled={simulate || !ready}
          onClick={() => dialog.current?.showModal()}
        >
          <span className={live ? 'online' : ''}>●</span> Inventario <span>↗</span>
        </button>
        <button
          className="generate"
          disabled={!ready || simulate}
          onClick={() => generateHome(false)}
        >
          Regenerar Inicio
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
          {!simulate &&
            ready &&
            fresh.current &&
            page === doc.homePage &&
            !doc.pages.find((p) => p.id === page)?.components.length && (
              <button className="start" onClick={() => dialog.current?.showModal()}>
                Elige dispositivos en Inventario para crear Inicio
              </button>
            )}
          <Canvas scale={fit * zoom} config={config} simulate={simulate} />
        </div>
        <div className="foot">
          <span>
            Waveshare 7B　1024 × 600
            {!live && !simulate && config.devices.length > 0 ? ' · Valores de ejemplo' : ''}
          </span>
          <span role="status">
            {simulate
              ? live
                ? 'Simulación local'
                : 'Simulación local · Valores de ejemplo'
              : status}
          </span>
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
          <Console
            onPublished={revisions}
            save={() =>
              saved.current?.document === doc ? Promise.resolve(saved.current.revision) : save()
            }
          />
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
      <dialog className="library" ref={library} onClose={() => showDesign(false)}>
        {design && <DesignSystem draft={doc} live={live} close={() => library.current?.close()} />}
      </dialog>
      <dialog className="inventory-dialog" ref={dialog} onClose={() => generateHome(true)}>
        <header className="inventory-header">
          <h2>Inventario</h2>
          <button onClick={() => dialog.current?.close()}>Listo</button>
        </header>
        <Inventory live={live} refresh={refresh} />
      </dialog>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
