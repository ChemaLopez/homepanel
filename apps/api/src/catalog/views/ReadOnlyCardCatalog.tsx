import { useState, type ComponentType } from 'react'
import { catalogItems, roomAppearance, type catalogExample } from '@homepanel/schema'
import { cards, hasDetail, summary, type DeviceCard } from '@homepanel/schema/domain/card.ts'
import type { Device } from '@homepanel/schema/domain/device.ts'
import type { EntityMetadata, TileProps } from '../../entities/shared/index.ts'
import { panelImages } from '../../panel-preview/panelImages'
import { CardSizeGallery } from '../previews/CardSizeGallery'
import { CatalogControls } from './CatalogControls'
import type { CatalogSize } from '../previews/card-preview-sizes'
import type { PreviewFilters } from '../catalog-route'

type ReadOnlyCardProps<State> = PreviewFilters & {
  metadata: EntityMetadata
  fixture: (stateId: string) => ReturnType<typeof catalogExample>
  normalizeState: (entity: Device, offline: boolean, card: DeviceCard) => State | undefined
  Tile: ComponentType<TileProps<State>>
  images?: Record<string, string>
  minimumSize?: Pick<CatalogSize['bounds'], 'width' | 'height'>
  showFeatured?: boolean
  onAdd?: (kind: EntityMetadata['kind']) => void
}

/** Normaliza una muestra ficticia y presenta la tarjeta en sus tamaños compatibles. */
export function ReadOnlyCardCatalog<State>({ initialState, mode, rows, metadata, fixture, normalizeState, Tile,
  images = panelImages, minimumSize, showFeatured = true, onAdd }: ReadOnlyCardProps<State>) {
  const item = catalogItems.find(({ id }) => id === metadata.id)!
  const [stateId, setStateId] = useState(() => item.states.find(({ id }) => id === initialState)?.id ?? item.states[0].id)
  const [actualSize, setActualSize] = useState(false)
  const [added, setAdded] = useState(false)
  const { entity, offline, additionalEntities } = fixture(stateId)
  const card = cards({ devices: [entity, ...additionalEntities] })[0]!
  const state = normalizeState(entity, offline, card)
  if (state === undefined) return null

  function fitsContent(sample: CatalogSize) {
    if (!minimumSize) return true
    const { bounds } = roomAppearance(card, 0, sample.count, sample.bounds)
    return bounds.width >= minimumSize.width && bounds.height >= minimumSize.height
  }

  function updateState(id: string) {
    const url = new URL(location.href)
    url.searchParams.set('estado', id)
    history.replaceState(null, '', url)
    setStateId(id)
  }

  return <>
    <section className="catalog-item" aria-labelledby="catalog-item-heading" data-actual-size={actualSize || undefined}>
      <CatalogControls item={item} state={stateId} actualSize={actualSize} updateState={updateState}
        toggleActualSize={() => setActualSize(value => !value)} onAdd={onAdd && metadata.canAdd ? () => {
          onAdd(item.kind)
          setAdded(true)
        } : undefined} />
      <CardSizeGallery sizes={metadata.sizes} mode={mode} rows={rows} showFeatured={showFeatured} fitsContent={fitsContent}
        renderCard={sample => <Tile appearance={roomAppearance(card, 0, sample.count, { ...sample.bounds, left: 0, top: 0 })}
          name={card.name} reading={summary(card)} canToggle={card.controls.length === 1} hasDetail={hasDetail(card)}
          images={images} state={state} />} />
    </section>
    {added && <p className="catalog-notice" role="status">{item.title} añadido al borrador. Vincúlalo con una entidad en el configurador.</p>}
  </>
}
