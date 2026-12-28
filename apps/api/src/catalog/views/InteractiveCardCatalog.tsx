import { useEffect, useState, type MouseEvent } from 'react'
import { catalogItems, type CatalogItem } from '@homepanel/schema'
import { InteractiveCardSimulation, type CatalogDetailSelection } from './InteractiveCardSimulation'
import { addCardToDraft } from '../add-card-to-draft'
import type { DetailAdapter } from './create-detail-adapter'
import { catalogItemPath, readInteractivePreviewFilters, type InteractivePreviewFilters } from '../catalog-route'

function selection(item: CatalogItem, { initialState, detail, mode, rows }: InteractivePreviewFilters): CatalogDetailSelection {
  const state = item.states.find(({ id }) => id === initialState)?.id ?? item.states[0].id
  return { item, state, detail, mode, rows }
}

/** Sincroniza la ficha con el historial del navegador y permite añadir la tarjeta al borrador. */
export function InteractiveCardCatalog({ adapter, ...params }: InteractivePreviewFilters & { adapter: DetailAdapter }) {
  const item = catalogItems.find(({ id }) => id === adapter.metadata.id)!
  const [selected, setSelected] = useState(() => selection(item, params))
  const [actualSize, setActualSize] = useState(false)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    function readLocation() {
      setSelected(selection(item, readInteractivePreviewFilters(new URLSearchParams(location.search))))
    }
    window.addEventListener('popstate', readLocation)
    return () => window.removeEventListener('popstate', readLocation)
  }, [item])

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const url = new URL(event.currentTarget.href)
    history.pushState(null, '', url)
    setSelected(selection(item, readInteractivePreviewFilters(url.searchParams)))
  }

  function updateState(state: string) {
    const url = new URL(location.href)
    url.searchParams.set('estado', state)
    history.replaceState(null, '', url)
    setSelected(selection(item, readInteractivePreviewFilters(url.searchParams)))
  }

  function closeDirect() {
    const url = new URL(location.href)
    url.searchParams.delete('vista')
    history.replaceState(null, '', url)
    setSelected(selection(item, readInteractivePreviewFilters(url.searchParams)))
  }

  const detailQuery = new URLSearchParams({ estado: selected.state, vista: 'detalle' })
  if (selected.mode) detailQuery.set('muestra', selected.mode)
  if (selected.rows) detailQuery.set('filas', String(selected.rows))

  return <>
    <InteractiveCardSimulation key={selected.state} selected={selected} adapter={adapter}
      detailUrl={`${catalogItemPath(item.id)}?${detailQuery}`} updateState={updateState} closeDirect={closeDirect}
      navigate={navigate} actualSize={actualSize} toggleActualSize={() => setActualSize((value) => !value)} onAdd={() => {
        addCardToDraft(item.kind)
        setAdded(true)
      }} />
    {added && <p className="catalog-notice" role="status">{item.title} añadido al borrador. Vincúlalo con una entidad en el configurador.</p>}
  </>
}
