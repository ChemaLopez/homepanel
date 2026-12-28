import { useMemo, useRef, useState, type MouseEvent } from 'react'
import { roomAppearance, simulateCatalogAction, type CatalogItem } from '@homepanel/schema'
import { cards, hasDetail, summary } from '@homepanel/schema/domain/card.ts'
import type { DetailAction } from '@homepanel/schema/domain/detail.ts'
import { panelImages } from '../ui/panel/panelImages'
import { CatalogPanel } from './CatalogPanel'
import { CatalogSpecimen } from './CatalogSpecimen'
import { automaticSamples, customSamples, featuredSamples, gridRows, type CatalogMode, type CatalogSize, type GridRow } from './catalog-sizes'
import type { RegisteredDetail } from './registry'

export type CatalogDetailSelection = {
  item: CatalogItem
  state: string
  detail: boolean
  mode: CatalogMode | undefined
  rows: GridRow | undefined
}

export function DetailCatalogView({ selected, updateState, closeDirect, navigate, onAdd, actualSize, toggleActualSize, implementation, detailUrl }: {
  selected: CatalogDetailSelection
  updateState: (state: string) => void
  closeDirect: () => void
  navigate: (event: MouseEvent<HTMLAnchorElement>) => void
  onAdd?: () => void
  actualSize: boolean
  toggleActualSize: () => void
  implementation: RegisteredDetail
  detailUrl: string
}) {
  const { item, state, detail, mode, rows } = selected
  const demo = useMemo(() => implementation.fixture(state), [implementation, state])
  const [entity, setEntity] = useState(demo.entity)
  const [tileOpen, setTileOpen] = useState(false)
  const trigger = useRef<HTMLElement | null>(null)
  const canOpen = implementation.hasDetail
  const card = cards({ devices: [entity, ...demo.additionalEntities] })[0]!
  const offline = demo.offline
  const view = implementation.bind(entity, offline, card)

  function apply(action: DetailAction) {
    setEntity((current) => simulateCatalogAction(current, action))
  }
  function close() {
    setTileOpen(false)
    if (detail) {
      closeDirect()
      requestAnimationFrame(() => document.getElementById('catalog-detail-link')?.focus())
    } else {
      trigger.current?.focus()
    }
  }
  function specimen(sample: CatalogSize) {
    const bounds = { ...sample.bounds, left: 0, top: 0 }
    const controls = {
      images: panelImages,
      onAction: apply,
      open: canOpen ? {
        label: `Abrir detalle de ${item.title}, ${sample.label}`,
        onClick: (event: MouseEvent<HTMLButtonElement>) => {
          trigger.current = event.currentTarget
          setTileOpen(true)
        },
      } : undefined,
    }
    const placement = {
      appearance: roomAppearance(card, 0, sample.count, bounds),
      name: card.name,
      reading: summary(card),
      hasDetail: hasDetail(card),
      canToggle: card.controls.length === 1,
    }
    return <CatalogSpecimen key={sample.id} sample={sample}>
      {view?.tile({ ...placement, ...controls })}
    </CatalogSpecimen>
  }
  function fits(sample: CatalogSize) {
    const grid = implementation.metadata.sizes
    return sample.columns >= grid.columns.min && sample.columns <= grid.columns.max &&
      sample.rows >= grid.rows.min && sample.rows <= grid.rows.max
  }

  function group(samples: CatalogSize[], groupId: string) {
    return <div className="catalog-specimens" data-capture={groupId}>
      {samples.filter(fits).map((sample) => specimen(sample))}
    </div>
  }
  function sizeList() {
    const groups = gridRows.map((row) => ({ row, samples: customSamples.filter((sample) => sample.rows === row && fits(sample)) }))
      .filter(({ samples }) => samples.length)
    const count = groups.reduce((total, { samples }) => total + samples.length, 0)
    return <details className="catalog-sizes" open={mode === 'personalizados' || rows !== undefined || undefined}>
      <summary>Ver los {count} tamaños personalizados</summary>
      {groups.filter(({ row }) => !rows || row === rows).map(({ row, samples }) => <section key={row}>
        <h4>{row} {row === 1 ? 'fila' : 'filas'}</h4>
        {group(samples, `personalizados-${row}`)}
      </section>)}
    </details>
  }

  return <section className="catalog-item" aria-labelledby="catalog-item-heading" data-actual-size={actualSize || undefined}>
    <header className="catalog-item-head">
      <div><h2 id="catalog-item-heading">{item.title}</h2><p>{canOpen ? 'Con detalle' : 'Solo lectura'} · Valores de ejemplo</p></div>
      <div className="catalog-controls">
        {canOpen && !detail && <a className="catalog-primary" id="catalog-detail-link" href={detailUrl} onClick={(event) => {
          navigate(event)
          if (event.defaultPrevented) setTileOpen(false)
        }}>Ver detalle ↗</a>}
        <label>Estado de muestra <select value={state} onChange={(event) => updateState(event.target.value)}>
          {item.states.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select></label>
        <button type="button" aria-pressed={actualSize} onClick={toggleActualSize}>Escala 1:1</button>
        {onAdd && implementation.metadata.canAdd && <button type="button" onClick={onAdd}>Añadir al diseño</button>}
      </div>
    </header>
    {(detail || tileOpen) && view?.detail && <CatalogPanel doc={demo.doc} title={card.name} offline={offline} close={close}>
      {view.detail({ images: panelImages, initialTab: demo.initialTab, onClose: close, onAction: apply })}
    </CatalogPanel>}
    {!detail && <section className="catalog-surface" aria-label="Tamaños del componente">
      {mode !== 'automatico' && <>{sizeList()}{!rows && group(featuredSamples, 'muestras-personalizadas')}</>}
      {mode !== 'personalizados' && group(automaticSamples, 'automatico')}
    </section>}
  </section>
}
