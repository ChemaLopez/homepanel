import { useState, type ComponentType, type ReactNode } from 'react'
import { catalogItems, roomAppearance, type catalogExample } from '@homepanel/schema'
import { cards, hasDetail, summary, type DeviceCard } from '@homepanel/schema/domain/card.ts'
import type { Device } from '@homepanel/schema/domain/device.ts'
import type { EntityMetadata, TileProps } from '../../entities/shared/index.ts'
import { panelImages } from '../../ui/panel/panelImages'
import { CatalogSpecimen } from '../CatalogSpecimen'
import { automaticSamples, featuredSamples, gridRows, gridSamples, type CatalogSize } from '../catalog-sizes'
import type { TileCatalogParams } from '../route-params'

type TileCatalogProps<State> = TileCatalogParams & {
  metadata: EntityMetadata
  fixture: (stateId: string) => ReturnType<typeof catalogExample>
  normalizeState: (entity: Device, offline: boolean, card: DeviceCard) => State | undefined
  Tile: ComponentType<TileProps<State>>
  images?: Record<string, string>
  minimumSize?: Pick<CatalogSize['bounds'], 'width' | 'height'>
  showFeatured?: boolean
  onAdd?: (kind: EntityMetadata['kind']) => void
  sourceLink?: (stateId: string) => ReactNode
  live?: { label: string; state: State }
}

export function TileCatalog<State>({ initialState, mode, rows, metadata, fixture, normalizeState, Tile,
  images = panelImages, minimumSize, showFeatured = true, onAdd, sourceLink, live }: TileCatalogProps<State>) {
  const item = catalogItems.find(({ id }) => id === metadata.id)!
  const [stateId, setStateId] = useState(() => item.states.find(({ id }) => id === initialState)?.id ?? item.states[0].id)
  const [actualSize, setActualSize] = useState(false)
  const [added, setAdded] = useState(false)
  const { entity, offline, additionalEntities } = fixture(stateId)
  const card = cards({ devices: [entity, ...additionalEntities] })[0]!
  const state = live ? live.state : normalizeState(entity, offline, card)
  if (state === undefined) return null

  const { sizes } = metadata
  function fits(sample: CatalogSize) {
    const supported = sample.columns >= sizes.columns.min && sample.columns <= sizes.columns.max &&
      sample.rows >= sizes.rows.min && sample.rows <= sizes.rows.max
    if (!supported || !minimumSize) return supported
    const { bounds } = roomAppearance(card, 0, sample.count, sample.bounds)
    return bounds.width >= minimumSize.width && bounds.height >= minimumSize.height
  }

  const groups = gridRows.map((row) => ({ row, samples: gridSamples(row).filter(fits) }))
    .filter(({ samples }) => samples.length)
  const sizeCount = groups.reduce((count, group) => count + group.samples.length, 0)
  const automaticSizes = automaticSamples.filter((sample) => sizes.automatic.some((id) => id === sample.id) && fits(sample))

  function updateState(id: string) {
    const url = new URL(location.href)
    url.searchParams.set('estado', id)
    history.replaceState(null, '', url)
    setStateId(id)
  }

  const specimens = (samples: CatalogSize[], capture: string) => <div className="catalog-specimens" data-capture={capture}>
    {samples.map((sample) => {
      const bounds = { ...sample.bounds, left: 0, top: 0 }
      return <CatalogSpecimen key={sample.id} sample={sample}>
        <Tile appearance={roomAppearance(card, 0, sample.count, bounds)} name={card.name} reading={summary(card)}
          canToggle={card.controls.length === 1} hasDetail={hasDetail(card)} images={images} state={state} />
      </CatalogSpecimen>
    })}
  </div>

  return <>
    <section className="catalog-item" aria-labelledby="catalog-item-heading" data-actual-size={actualSize || undefined}>
      <header className="catalog-item-head">
        <div><h2 id="catalog-item-heading">{item.title}</h2>
          {live ? <p role="status">{live.label}</p> : <p>Solo lectura · Valores de ejemplo</p>}
        </div>
        <div className="catalog-controls">
          {sourceLink?.(stateId)}
          {!live && <label>Estado de muestra <select value={stateId} onChange={(event) => updateState(event.target.value)}>
            {item.states.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select></label>}
          <button type="button" aria-pressed={actualSize} onClick={() => setActualSize((value) => !value)}>Escala 1:1</button>
          {onAdd && metadata.canAdd && <button type="button" onClick={() => {
            onAdd(item.kind)
            setAdded(true)
          }}>Añadir al diseño</button>}
        </div>
      </header>
      <section className="catalog-surface" aria-label="Tamaños del componente">
        {mode !== 'automatico' && <>
          <details className="catalog-sizes" open={mode === 'personalizados' || rows !== undefined || undefined}>
            <summary>Ver los {sizeCount} tamaños personalizados</summary>
            {groups.filter(({ row }) => !rows || row === rows).map(({ row, samples }) => <section key={row}>
              <h4>{row} {row === 1 ? 'fila' : 'filas'}</h4>
              {specimens(samples, `personalizados-${row}`)}
            </section>)}
          </details>
          {showFeatured && !rows && specimens(featuredSamples.filter(fits), 'muestras-personalizadas')}
        </>}
        {mode !== 'personalizados' && specimens(automaticSizes, 'automatico')}
      </section>
    </section>
    {added && <p className="catalog-notice" role="status">{item.title} añadido al borrador. Vincúlalo con una entidad en el configurador.</p>}
  </>
}
