import { useMemo, useRef, useState, type MouseEvent } from 'react'
import { roomAppearance, simulateCatalogAction, type CatalogItem } from '@homepanel/schema'
import { cards, hasDetail, summary } from '@homepanel/schema/domain/card.ts'
import type { DetailAction } from '@homepanel/schema/domain/detail.ts'
import { panelImages } from '../../panel-preview/panelImages'
import { PanelDetailPreview } from '../previews/PanelDetailPreview'
import { CardSizeGallery } from '../previews/CardSizeGallery'
import { CatalogControls } from './CatalogControls'
import type { CatalogMode, CatalogSize, GridRow } from '../previews/card-preview-sizes'
import type { DetailAdapter } from './create-detail-adapter'

/** Selección de entidad, estado y vista que se reconstruye al navegar. */
export type CatalogDetailSelection = {
  item: CatalogItem
  state: string
  detail: boolean
  mode: CatalogMode | undefined
  rows: GridRow | undefined
}

/** Simula las acciones sobre la entidad de ejemplo y devuelve el foco al cerrar el detalle. */
export function InteractiveCardSimulation({ selected, updateState, closeDirect, navigate, onAdd, actualSize, toggleActualSize, adapter, detailUrl }: {
  selected: CatalogDetailSelection
  updateState: (state: string) => void
  closeDirect: () => void
  navigate: (event: MouseEvent<HTMLAnchorElement>) => void
  onAdd?: () => void
  actualSize: boolean
  toggleActualSize: () => void
  adapter: DetailAdapter
  detailUrl: string
}) {
  const { item, state, detail, mode, rows } = selected
  const demo = useMemo(() => adapter.fixture(state), [adapter, state])
  const [entity, setEntity] = useState(demo.entity)
  const [tileOpen, setTileOpen] = useState(false)
  const trigger = useRef<HTMLElement | null>(null)
  const card = cards({ devices: [entity, ...demo.additionalEntities] })[0]!
  const offline = demo.offline
  const view = adapter.bind(entity, offline, card)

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
      open: {
        label: `Abrir detalle de ${item.title}, ${sample.label}`,
        onClick: (event: MouseEvent<HTMLButtonElement>) => {
          trigger.current = event.currentTarget
          setTileOpen(true)
        },
      },
    }
    const placement = {
      appearance: roomAppearance(card, 0, sample.count, bounds),
      name: card.name,
      reading: summary(card),
      hasDetail: hasDetail(card),
      canToggle: card.controls.length === 1,
    }
    return view?.tile({ ...placement, ...controls })
  }

  return <section className="catalog-item" aria-labelledby="catalog-item-heading" data-actual-size={actualSize || undefined}>
    <CatalogControls item={item} state={state} actualSize={actualSize} hasDetail updateState={updateState}
      toggleActualSize={toggleActualSize} onAdd={adapter.metadata.canAdd ? onAdd : undefined}>
      {!detail && <a className="catalog-primary" id="catalog-detail-link" href={detailUrl} onClick={(event) => {
        navigate(event)
        if (event.defaultPrevented) setTileOpen(false)
      }}>Ver detalle ↗</a>}
    </CatalogControls>
    {(detail || tileOpen) && view && <PanelDetailPreview doc={demo.doc} title={card.name} offline={offline} close={close}>
      {view.detail({ images: panelImages, initialTab: demo.initialTab, onClose: close, onAction: apply })}
    </PanelDetailPreview>}
    {!detail && <CardSizeGallery sizes={adapter.metadata.sizes} mode={mode} rows={rows} renderCard={specimen} />}
  </section>
}
