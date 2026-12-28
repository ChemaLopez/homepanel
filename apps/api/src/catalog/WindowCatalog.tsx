import { useState } from 'react'
import { catalogItems, roomAppearance } from '@homepanel/schema'
import { cards, summary } from '@homepanel/schema/domain/card.ts'
import { WindowFixture, WindowMetadata, WindowTile, normalizeWindowState } from '../entities/window/index.ts'
import { CatalogNavigation } from './CatalogNavigation'
import { CatalogSpecimen } from './CatalogSpecimen'
import { automaticSamples, gridRows, gridSamples, type CatalogSize } from './catalog-sizes'
import type { WindowCatalogParams } from './route-params'
import { panelImages } from '../ui/panel/panelImages'

const item = catalogItems.find(({ id }) => id === WindowMetadata.id)!
const roomSizes = WindowMetadata.sizes.rooms
const groups = gridRows.map((row) => ({
  row,
  samples: gridSamples('habitaciones', row).filter(({ columns, rows }) =>
    columns >= roomSizes.columns.min && columns <= roomSizes.columns.max &&
    rows >= roomSizes.rows.min && rows <= roomSizes.rows.max),
}))
const sizeCount = groups.reduce((count, group) => count + group.samples.length, 0)
const automaticSizes = automaticSamples.filter(({ id }) => WindowMetadata.sizes.automatic.some((size) => size === id))

export function WindowCatalog(params: WindowCatalogParams) {
  return <main className="component-catalog">
    <CatalogNavigation active={WindowMetadata.id} />
    <WindowSamples {...params} />
  </main>
}

function WindowSamples({ initialState, surface, rows }: WindowCatalogParams) {
  const [stateId, setStateId] = useState(() => item.states.find(({ id }) => id === initialState)?.id ?? item.states[0].id)
  const [actualSize, setActualSize] = useState(false)
  const { entity, offline, additionalEntities } = WindowFixture(stateId)
  const state = normalizeWindowState(entity, offline)
  if (!state) return null
  const card = cards({ devices: [entity, ...additionalEntities] })[0]!

  function updateState(id: string) {
    const url = new URL(location.href)
    url.searchParams.set('estado', id)
    history.replaceState(null, '', url)
    setStateId(id)
  }

  const specimens = (samples: CatalogSize[], capture: string) => {
    return <div className="catalog-specimens" data-capture={capture}>
      {samples.map((sample) => {
        const bounds = { ...sample.bounds, left: 0, top: 0 }
        return <CatalogSpecimen key={sample.id} sample={sample}>
          <WindowTile surface="room" appearance={roomAppearance(card, 0, sample.count, bounds)}
            name={card.name} reading={summary(card)} canToggle={false} hasDetail={false} images={panelImages} state={state} />
        </CatalogSpecimen>
      })}
    </div>
  }

  return <section className="catalog-item" aria-labelledby="catalog-item-heading" data-actual-size={actualSize || undefined}>
    <header className="catalog-item-head">
      <div><h2 id="catalog-item-heading">{item.title}</h2><p>Solo lectura · Valores de ejemplo</p></div>
      <div className="catalog-controls">
        <label>Estado de muestra <select value={stateId} onChange={(event) => updateState(event.target.value)}>
          {item.states.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select></label>
        <button type="button" aria-pressed={actualSize} onClick={() => setActualSize((value) => !value)}>Escala 1:1</button>
      </div>
    </header>
    <section className="catalog-surface" aria-label="Habitaciones">
      <h3>Habitaciones</h3>
      {surface !== 'automatico' && <details className="catalog-sizes" open={surface === 'habitaciones' || undefined}>
        <summary>Ver los {sizeCount} tamaños personalizados</summary>
        {groups.filter(({ row }) => !rows || surface !== 'habitaciones' || row === rows).map(({ row, samples }) => <section key={row}>
          <h4>{row} {row === 1 ? 'fila' : 'filas'}</h4>
          {specimens(samples, `habitaciones-${row}`)}
        </section>)}
      </details>}
      {surface !== 'habitaciones' && specimens(automaticSizes, 'automatico')}
    </section>
  </section>
}
