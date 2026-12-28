import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { catalogItems, roomAppearance, simulateCatalogAction, type CatalogItem, type Kind, type PanelDocument } from '@homepanel/schema'
import { cards, hasDetail, summary } from '@homepanel/schema/domain/card.ts'
import type { DetailAction } from '@homepanel/schema/domain/detail.ts'
import { getCatalogEntity, getLiveRouterView } from '../../../entities/registry.ts'
import { RoomReadings } from '../../../entities/shared/tiles.tsx'
import { panelImages } from './preview/panelImages'
import { CatalogPanel, CatalogScale } from './CatalogPanel'
import { routerSourceLabels, useRouterLive } from './catalog-router'
import { automaticSamples, gridRows, gridSamples, homeExamples, type CatalogSize, type GridRow, type Surface } from './catalog-sizes'
import routerArt from '../../../../../../firmware/assets/icons/studio/hero_router.svg?url&no-inline'
import '@homepanel/design-system/styles'
import './catalog.css'

const catalogImages = { ...panelImages, hero_router: routerArt }

type CatalogRoute = {
  item: CatalogItem
  state: string
  detail: boolean
  live: boolean
  surface: Surface | 'ambiente' | undefined
  rows: GridRow | undefined
}

function route(params = new URLSearchParams()): CatalogRoute {
  const item = catalogItems.find(({ id }) => id === params.get('entidad')) ?? catalogItems[0]
  const state = item.states.find(({ id }) => id === params.get('estado'))?.id ?? item.states[0]!.id
  const canOpen = getCatalogEntity(item.id).hasDetail
  const surface = params.get('superficie')
  return {
    item, state, detail: canOpen && params.get('vista') === 'detalle',
    live: item.id === 'router' && params.get('fuente') === 'ha',
    surface: surface === 'inicio' || surface === 'habitaciones' || surface === 'automatico' || surface === 'ambiente' ? surface : undefined,
    rows: gridRows.find((r) => String(r) === params.get('filas')),
  }
}

export function Catalog({ onAdd }: { onAdd?: (kind: Kind) => void }) {
  const [selected, setSelected] = useState(route)
  const [ready, setReady] = useState(false)
  const [notice, setNotice] = useState('')
  const [actualSize, setActualSize] = useState(false)
  useEffect(() => {
    const readLocation = () => setSelected(route(new URLSearchParams(location.search)))
    readLocation()
    setReady(true)
    window.addEventListener('popstate', readLocation)
    return () => window.removeEventListener('popstate', readLocation)
  }, [])

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const url = new URL(event.currentTarget.href)
    history.pushState(null, '', url)
    setSelected(route(url.searchParams))
  }
  function updateState(value: string) {
    const url = new URL(location.href)
    url.searchParams.set('estado', value)
    history.replaceState(null, '', url)
    setSelected(route(url.searchParams))
  }
  function closeDirect() {
    const url = new URL(location.href)
    url.searchParams.delete('vista')
    history.replaceState(null, '', url)
    setSelected(route(url.searchParams))
  }

  return <main className="component-catalog" data-actual-size={actualSize || undefined} data-catalog-ready={ready ? 'true' : 'false'}>
    <h1>Catálogo de componentes</h1>
    <nav className="catalog-items" aria-label="Componentes del catálogo">
      {catalogItems.map((item) => <a key={item.id} href={'/catalogo?entidad=' + item.id}
        aria-current={item.id === selected.item.id ? 'page' : undefined} onClick={navigate}>{item.title}</a>)}
    </nav>
    <CatalogItemView key={`${selected.item.id}:${selected.state}:${selected.detail}:${selected.live}`} selected={selected}
      updateState={updateState} closeDirect={closeDirect} navigate={navigate}
      actualSize={actualSize} toggleActualSize={() => setActualSize((value) => !value)} onAdd={onAdd && ((item) => {
        onAdd(item.kind)
        setNotice(`${item.title} añadido al borrador. Vincúlalo con una entidad en el configurador.`)
      })} />
    {notice && <p className="catalog-notice" role="status">{notice}</p>}
  </main>
}

function CatalogItemView({ selected, updateState, closeDirect, navigate, onAdd, actualSize, toggleActualSize }: {
  selected: CatalogRoute
  updateState: (state: string) => void
  closeDirect: () => void
  navigate: (event: MouseEvent<HTMLAnchorElement>) => void
  onAdd?: (item: CatalogItem) => void
  actualSize: boolean
  toggleActualSize: () => void
}) {
  const { item, state, detail, live, surface, rows } = selected
  const implementation = getCatalogEntity(item.id)
  const demo = useMemo(() => implementation.fixture(state), [implementation, state])
  const [entity, setEntity] = useState(demo.entity)
  const [open, setOpen] = useState<Surface | undefined>(detail ? (surface === 'habitaciones' ? surface : 'inicio') : undefined)
  const trigger = useRef<HTMLElement | null>(null)
  const canOpen = implementation.hasDetail
  const card = cards({ devices: [entity, ...demo.additionalEntities] })[0]!
  const snapshot = useRouterLive(live)
  const offline = live ? snapshot.status === 'offline' : demo.offline
  const view = live ? getLiveRouterView(snapshot) : implementation.bind(entity, offline, card)
  const detailUrl = `/catalogo?entidad=${item.id}&${live ? 'fuente=ha' : 'estado=' + state}&vista=detalle`
  const source = new URLSearchParams({ entidad: item.id, estado: state })
  if (!live) source.set('fuente', 'ha')
  if (detail) source.set('vista', 'detalle')
  if (surface) source.set('superficie', surface)
  if (rows) source.set('filas', String(rows))

  function apply(action: DetailAction) {
    setEntity((current) => simulateCatalogAction(current, action))
  }
  function close() {
    setOpen(undefined)
    if (detail) {
      closeDirect()
      requestAnimationFrame(() => document.getElementById('catalog-detail-link')?.focus())
    } else {
      trigger.current?.focus()
    }
  }
  function specimen(sample: CatalogSize, context: Surface) {
    const bounds = { ...sample.bounds, left: 0, top: 0 }
    const controls = {
      images: catalogImages,
      onAction: apply,
      open: canOpen ? {
        label: `Abrir detalle de ${item.title}, ${sample.label}`,
        onClick: (event: MouseEvent<HTMLButtonElement>) => {
          trigger.current = event.currentTarget
          setOpen(context)
        },
      } : undefined,
    }
    const placement = context === 'inicio' ? {
      surface: 'home' as const,
      config: { ...demo.tile, layout: { column: 0, row: 0, columns: sample.columns, rows: sample.rows } },
      bounds,
    } : {
      surface: 'room' as const,
      appearance: roomAppearance(card, 0, sample.count, bounds),
      name: card.name,
      reading: summary(card),
      hasDetail: hasDetail(card),
      canToggle: card.controls.length === 1,
    }
    return <article className="catalog-specimen" key={sample.id} data-size={sample.id}>
      <header><span>{sample.label}</span><small>{bounds.width} × {bounds.height} px</small></header>
      <CatalogScale width={bounds.width}>
        <div className="catalog-tile" style={{ height: bounds.height }}>
          {view?.tile({ ...placement, ...controls })}
        </div>
      </CatalogScale>
    </article>
  }
  function fits(sample: CatalogSize, context: Surface) {
    const { home, rooms } = implementation.metadata.sizes
    const grid = context === 'inicio' ? home : rooms
    return !!grid && sample.columns >= grid.columns.min && sample.columns <= grid.columns.max &&
      sample.rows >= grid.rows.min && sample.rows <= grid.rows.max
  }

  function group(context: Surface, samples: CatalogSize[], groupId: string = context) {
    return <div className="catalog-specimens" data-capture={groupId}>
      {samples.filter((sample) => fits(sample, context)).map((sample) => specimen(sample, context))}
    </div>
  }
  function sizeList(context: 'inicio' | 'habitaciones') {
    const groups = gridRows.map((row) => ({ row, samples: gridSamples(context, row).filter((sample) => fits(sample, context)) }))
      .filter(({ samples }) => samples.length)
    const count = groups.reduce((total, { samples }) => total + samples.length, 0)
    return <details className="catalog-sizes" open={surface === context || undefined}>
      <summary>Ver los {count} tamaños{context === 'habitaciones' ? ' personalizados' : ''}</summary>
      {groups.filter(({ row }) => !rows || surface !== context || row === rows).map(({ row, samples }) => <section key={row}>
        <h4>{row} {row === 1 ? 'fila' : 'filas'}</h4>
        {group(context, samples, `${context}-${row}`)}
      </section>)}
    </details>
  }

  return <section className="catalog-item" aria-labelledby="catalog-item-heading">
    <header className="catalog-item-head">
      <div><h2 id="catalog-item-heading">{item.title}</h2>{live
        ? <p role="status">{routerSourceLabels[snapshot.status]}</p>
        : <p>{canOpen ? 'Con detalle' : 'Solo lectura'} · Valores de ejemplo</p>}</div>
      <div className="catalog-controls">
        {canOpen && !detail && <a className="catalog-primary" id="catalog-detail-link" href={detailUrl} onClick={navigate}>Ver detalle ↗</a>}
        {item.id === 'router' && <a href={'/catalogo?' + source} onClick={navigate}>{live ? 'Ver muestra' : 'Ver lecturas reales'}</a>}
        {!live && <label>Estado de muestra <select value={state} onChange={(event) => updateState(event.target.value)}>
          {item.states.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select></label>}
        <button type="button" aria-pressed={actualSize} onClick={toggleActualSize}>Escala 1:1</button>
        {onAdd && implementation.metadata.canAdd && <button type="button" onClick={() => onAdd(item)}>Añadir al diseño</button>}
      </div>
    </header>
    {open && view?.detail && <CatalogPanel doc={demo.doc} surface={open} title={card.name} offline={offline} close={close}>
      {view.detail({ images: catalogImages, initialTab: demo.initialTab, onClose: close, onAction: apply })}
    </CatalogPanel>}
    {!detail && (surface === 'ambiente' ? <AmbientExample doc={demo.doc} /> : <>
      {implementation.metadata.sizes.home && (!surface || surface === 'inicio') && <section className="catalog-surface" aria-label="Inicio">
        <h3>Inicio</h3>
        {sizeList('inicio')}
        {!surface && group('inicio', homeExamples, 'inicio-destacados')}
      </section>}
      {surface !== 'inicio' && <section className="catalog-surface" aria-label="Habitaciones">
        <h3>Habitaciones</h3>
        {surface !== 'automatico' && sizeList('habitaciones')}
        {surface !== 'habitaciones' && group('automatico', automaticSamples)}
      </section>}
    </>)}
  </section>
}

function AmbientExample({ doc }: { doc: PanelDocument }) {
  const ambient = cards(doc.selection).find((card) => card.readings.some((r) => r.kind === 'temperature') &&
    card.readings.some((r) => r.kind === 'humidity') && !card.controls.length)!
  const { bounds, count } = automaticSamples[0]!
  const style = roomAppearance(ambient, 0, count, { ...bounds, left: 0, top: 0 })
  return <div data-capture="ambiente">
    <CatalogScale width={bounds.width}>
      <div className="catalog-tile" style={{ height: bounds.height }}>
        <RoomReadings appearance={style} images={panelImages} />
      </div>
    </CatalogScale>
  </div>
}
