import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  colors,
  cardExamples,
  panelEntries,
  previewSelection,
  panelDocument,
  source,
  definitions,
  homeFrame,
  pixels,
  roomAppearance,
  samplePage,
  sampleRoom,
  pageOrder,
  navigationExample,
  exampleDocument,
  type Component,
  type PanelDocument,
} from '@homepanel/schema'
import { hasDetail, simpleSwitch } from '@homepanel/schema/domain/card.ts'
import { Canvas } from '../canvas/Canvas'
import { NativePanel } from './NativePanel'
import { api, type Revision } from '../api'
import type { Discovery } from '@homepanel/schema/domain/api.ts'
import './design.css'

const sections = ['Tarjetas', 'Navegación', 'Pantallas', 'Colores'] as const
const scenarios = [
  'Normal',
  'Activo',
  'Inactivo',
  'Valor cero',
  'No disponible',
  'Sin conexión',
  'Nombre largo',
  'Aviso',
]
type Section = (typeof sections)[number]
function exampleState(scenario: string, base: PanelDocument) {
  const doc = structuredClone(base)
  for (const d of doc.selection.devices) {
    if (scenario === 'Aviso') {
      if (d.metric === 'paper') d.state = 'on'
      if (d.metric === 'wan') d.state = 'off'
      if (d.domain === 'vacuum') d.state = 'error'
    }
    if (scenario === 'No disponible') d.state = 'unavailable'
    if (scenario === 'Valor cero') {
      if (d.domain === 'sensor') d.state = '0'
      if (d.domain === 'climate') d.current_temperature = 0
      if (d.domain === 'cover') d.current_position = 0
    }
    if (scenario === 'Activo' || scenario === 'Inactivo') {
      const on = scenario === 'Activo'
      if (d.domain === 'climate') {
        d.state = on ? (d.modes.find((m) => m !== 'off') ?? d.state) : 'off'
        d.hvac_action = null
      } else if (d.domain === 'cover' || d.domain === 'valve') {
        d.state = on ? 'open' : 'closed'
        d.current_position = on ? 100 : 0
      } else if (d.domain === 'vacuum') d.state = on ? 'cleaning' : 'docked'
      else if (d.metric === 'printing') d.state = on ? 'printing' : 'idle'
      else if (d.domain !== 'sensor') d.state = on ? 'on' : 'off'
    }
  }
  if (scenario === 'Nombre largo') {
    for (const c of doc.selection.cards ?? [])
      c.alias = 'Dispositivo de la habitación del fondo junto a la ventana'
    for (const c of doc.pages[0]!.components)
      c.properties.title += ' de la planta superior junto a la ventana'
  }
  return doc
}

type Entry = ReturnType<typeof cardExamples>['Dispositivos'][number]
type Preview = { tile: Component } | { count: number; detail?: boolean }
const common = [
  [2, 1],
  [2, 2],
  [4, 2],
] as const
const sizes = Array.from({ length: 32 }, (_, i) => [(i % 8) + 1, Math.floor(i / 8) + 1] as const)
const roomSizes = [
  [4, 'Compacta'],
  [2, 'Vertical'],
  [1, 'Completa'],
] as const

// La miniatura se recorta después de dibujar el componente, sin duplicar sus estilos.
function Sample({
  bounds,
  scale,
  name,
  children,
  open,
}: {
  bounds: ReturnType<typeof pixels>
  scale: number
  name: string
  children: ReactNode
  open: () => void
}) {
  const { left, top, width, height } = bounds
  return (
    <div className="specimen" style={{ width: width * scale }}>
      <div className="specimen-label">
        <b>{name}</b>
        <span>
          {width} × {height} px
        </span>
      </div>
      <div className="specimen-window" style={{ height: height * scale }}>
        <div
          inert
          className="panel"
          style={{ transform: `scale(${scale}) translate(${-left}px,${-top}px)` }}
        >
          {children}
        </div>
        <button aria-label={'Ver en pantalla · ' + name} title="Ver en pantalla" onClick={open} />
      </div>
    </div>
  )
}

const Samples = memo(function Samples({
  doc,
  entry,
  scale,
  offline,
  open,
  all,
  examples,
  expand,
}: {
  doc: PanelDocument
  entry: Entry
  scale: number
  offline: boolean
  open: (preview: Preview) => void
  examples: boolean
  all: boolean
  expand: (all: boolean) => void
}) {
  const { card, tile } = entry

  return (
    <>
      <div className="sample-heading">
        <h3>Inicio</h3>
        <button aria-expanded={all} onClick={() => expand(!all)}>
          {all ? 'Tamaños habituales' : 'Ver los 32 tamaños'}
        </button>
      </div>
      <div className="specimens">
        {(all ? sizes : common).map(([columns, rows]) => {
          const c = { ...tile, layout: { column: 0, row: 0, columns, rows } }
          const name = columns + ' × ' + rows
          const sample = samplePage(doc, c)
          return (
            <Sample
              key={name}
              name={name}
              bounds={pixels(c.layout, homeFrame(sample, sample.homePage))}
              scale={scale}
              open={() => open({ tile: c })}
            >
              <NativePanel doc={sample} pending={examples ? 3 : 0} offline={offline} />
            </Sample>
          )
        })}
      </div>
      {card && (
        <>
          <div className="sample-heading">
            <h3>Habitaciones</h3>
            <span>Tamaño automático</span>
          </div>
          <div className="specimens">
            {roomSizes.map(([count, name]) => (
              <Sample
                key={count}
                name={name}
                scale={scale}
                bounds={roomAppearance(card, 0, count).bounds}
                open={() => open({ count })}
              >
                <NativePanel
                  doc={sampleRoom(doc, card, count)}
                  roomSlots={count}
                  tab={1}
                  offline={offline}
                />
              </Sample>
            ))}
          </div>
        </>
      )}
    </>
  )
})

function behavior({ tile, card }: Entry) {
  if (card && hasDetail(card)) return 'Con detalle'
  if (card && simpleSwitch(card)) return 'Control directo'
  if (tile.type === 'todo' || tile.type === 'navigation' || tile.type === 'room')
    return 'Navegación'
  return 'Solo lectura'
}

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}

type Reference = Revision & { published: boolean }
export function DesignSystem({
  draft,
  live,
  close,
}: {
  draft: PanelDocument
  live: Discovery | undefined
  close: () => void
}) {
  const [reference, setReference] = useState<Reference | null>()
  const [error, warn] = useState(false)
  const [inventory] = useState(live?.catalog)
  useEffect(() => {
    api<Reference | null>('designs/' + draft.id + '/screen')
      .then((r) => setReference(r ? { ...r, document: panelDocument.parse(r.document) } : null))
      .catch(() => {
        warn(true)
        setReference(null)
      })
  }, [draft.id])
  const [choice, choose] = useState<string>()
  const populated = (d: PanelDocument) =>
    d.selection.devices.length > 0 || d.pages.some((p) => p.components.length)
  const selected =
    choice ??
    (reference && populated(reference.document)
      ? 'screen'
      : populated(draft)
        ? 'draft'
        : 'examples')
  const base = useMemo(() => {
    if (selected === 'examples') return exampleDocument()
    const doc = selected === 'screen' ? reference!.document : draft
    return { ...doc, selection: previewSelection(doc.selection, inventory) }
  }, [selected, draft, reference, inventory])
  if (reference === undefined) return <p>Consultando la referencia de pantalla…</p>
  const selector = (
    <select aria-label="Origen" value={selected} onChange={(e) => choose(e.target.value)}>
      <option value="screen" disabled={!reference || !populated(reference.document)}>
        {reference
          ? (reference.published ? 'Pantalla · OTA' : 'Referencia local') +
            ' #' +
            reference.revision
          : error
            ? 'Error al consultar pantalla'
            : 'Sin referencia de pantalla'}
      </option>
      <option value="draft" disabled={!populated(draft)}>
        Borrador
      </option>
      <option value="examples">Ejemplos</option>
    </select>
  )
  return (
    <Gallery
      key={selected}
      base={base}
      examples={selected === 'examples'}
      selector={selector}
      close={close}
      live={!!inventory}
    />
  )
}
function Gallery({
  base,
  examples,
  selector,
  close,
  live,
}: {
  base: PanelDocument
  examples: boolean
  selector: ReactNode
  close: () => void
  live: boolean
}) {
  const [section, select] = useState<Section>('Tarjetas')
  const [position, setPosition] = useState(1)
  const navigation = section === 'Navegación'
  const demoNavigation =
    navigation &&
    (examples ||
      (position ? base.pages.length < (position === 2 ? 3 : 2) : base.pages.length !== 1))
  const [scenario, change] = useState('Normal')
  const [query, search] = useState('')
  const [selected, choose] = useState('')
  const [actual, toggle] = useState(false)
  const [all, expand] = useState(false)
  const scroll = useRef(0)
  const [run, reset] = useState(0)
  const [preview, open] = useState<Preview>()
  const stage = useRef<HTMLDivElement>(null)
  const [width, resize] = useState(1024)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => resize(entry!.contentRect.width))
    observer.observe(stage.current!)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    stage.current?.scrollTo(0, preview ? 0 : scroll.current)
  }, [section, selected, preview])
  const show = useMemo(
    () => (sample: Preview) => {
      scroll.current = stage.current?.scrollTop ?? 0
      open(sample)
    },
    [],
  )
  const doc = useMemo(() => exampleState(scenario, base), [scenario, base])
  const catalog = useMemo(() => (examples ? cardExamples(doc) : panelEntries(doc)), [doc, examples])
  const entries = Object.values(catalog).flat()
  const entry = entries.find((c) => c.id === selected) ?? entries[0]!
  const { card, label, tile } = entry
  const viewing = section === 'Tarjetas'
  const screen = useMemo(() => {
    if (demoNavigation)
      return exampleState(scenario, position ? navigationExample() : exampleDocument())
    if (!preview) return doc
    if ('tile' in preview) return samplePage(doc, { ...tile, layout: preview.tile.layout })
    if (preview.detail)
      return doc.pages.some((p) => p.components.includes(tile)) ? doc : samplePage(doc, tile)
    return sampleRoom(doc, card!, preview.count)
  }, [doc, card, tile, preview, demoNavigation, position, scenario])
  const scale = actual ? 1 : Math.max(0.25, Math.min(1, (width - 32) / 1016))
  const offline = scenario === 'Sin conexión'
  const matches = (item: Entry) =>
    normalize(
      item.label +
        ' ' +
        (source(item.tile)?.entityId ?? '') +
        ' ' +
        definitions[item.tile.type][0] +
        ' ' +
        behavior(item),
    ).includes(normalize(query.trim()))
  return (
    <div className="design">
      <header className="design-header">
        <h2>Sistema de diseño</h2>
        <div className="design-tabs">
          {sections.map((s) => (
            <button
              key={s}
              aria-pressed={section === s}
              onClick={() => {
                scroll.current = 0
                select(s)
                open(undefined)
              }}
            >
              {s}
            </button>
          ))}
        </div>
        {selector}
        <button onClick={close}>Volver al editor ×</button>
      </header>
      <div className="design-body">
        {viewing && (
          <div className="component-list">
            <input
              type="search"
              placeholder="Buscar componente"
              aria-label="Buscar componente"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {Object.entries(catalog).map(([group, items]) => {
              const filtered = items.filter(matches)
              return filtered.length ? (
                <div key={group}>
                  <h3>{group}</h3>
                  {filtered.map((item) => (
                    <button
                      key={item.id}
                      aria-pressed={entry.id === item.id}
                      onClick={() => {
                        scroll.current = 0
                        choose(item.id)
                        open(undefined)
                      }}
                    >
                      {item.label}
                      {item.card && hasDetail(item.card) && <span>Detalle</span>}
                    </button>
                  ))}
                </div>
              ) : null
            })}
            {!entries.some(matches) && <p>Sin coincidencias</p>}
          </div>
        )}
        <div className="design-main">
          {section !== 'Colores' && (
            <div className="design-controls">
              <div>
                <h2>{viewing ? label : section}</h2>
                <span>
                  {viewing
                    ? (definitions[tile.type][0] === label
                        ? ''
                        : definitions[tile.type][0] + ' · ') + behavior(entry)
                    : 'Simulación local'}
                  {viewing && source(tile) && ' · ' + source(tile)!.entityId}
                  {examples || demoNavigation
                    ? ' · Datos ficticios'
                    : live
                      ? ' · Lecturas al abrir'
                      : ' · Valores de ejemplo'}
                </span>
              </div>
              {preview ? (
                <button onClick={() => open(undefined)}>‹ Volver a tamaños</button>
              ) : (
                viewing &&
                card &&
                hasDetail(card) && (
                  <button className="see-detail" onClick={() => show({ count: 1, detail: true })}>
                    Ver detalle ↗
                  </button>
                )
              )}
              {navigation && (
                <select
                  aria-label="Posición inicial"
                  value={position}
                  onChange={(e) => setPosition(Number(e.target.value))}
                >
                  {['Página única', 'Primera', 'Intermedia', 'Última'].map((s, i) => (
                    <option key={s} value={i}>
                      {s}
                    </option>
                  ))}
                </select>
              )}
              <select aria-label="Estado" value={scenario} onChange={(e) => change(e.target.value)}>
                {scenarios.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <button aria-pressed={actual} onClick={() => toggle(!actual)}>
                Escala 1:1
              </button>
              {(preview || !viewing) && (
                <button
                  onClick={() => {
                    reset(run + 1)
                    change('Normal')
                  }}
                >
                  Restablecer
                </button>
              )}
            </div>
          )}
          <div className="design-stage" ref={stage}>
            {section === 'Colores' ? (
              <div className="swatches">
                {Object.entries(colors).map(([name, value]) => (
                  <div key={name}>
                    <div style={{ background: value }} />
                    <code>--color-{name}</code>
                    <small>{value}</small>
                  </div>
                ))}
              </div>
            ) : viewing && !preview ? (
              <div className="comparison" style={{ width: 1016 * scale + 32 }}>
                <Samples
                  key={entry.id}
                  doc={doc}
                  entry={entry}
                  scale={scale}
                  offline={offline}
                  open={show}
                  examples={examples}
                  all={all}
                  expand={expand}
                />
                <p>
                  Selecciona un tamaño para probarlo a 1024 × 600. Los controles solo cambian la
                  simulación local.
                </p>
              </div>
            ) : (
              <Canvas
                key={[section, entry.id, scenario, run, position].join('-')}
                example={screen}
                fictional={examples || demoNavigation}
                initialPage={
                  navigation
                    ? pageOrder(screen)[
                        position === 3 ? screen.pages.length - 1 : Math.max(0, position - 1)
                      ]
                    : undefined
                }
                config={screen.selection}
                simulate
                roomSlots={
                  preview && 'count' in preview && !preview.detail ? preview.count : undefined
                }
                initialTab={
                  preview && 'count' in preview && !preview.detail ? 'Habitaciones' : 'Inicio'
                }
                initialDetail={
                  preview && 'count' in preview && preview.detail
                    ? screen === doc
                      ? tile.id
                      : screen.pages[0]!.components[0]!.id
                    : undefined
                }
                scale={actual ? 1 : Math.min(1, width / 1024)}
                offline={offline}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
