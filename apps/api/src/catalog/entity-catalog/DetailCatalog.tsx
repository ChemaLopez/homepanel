import { useEffect, useState, type MouseEvent } from 'react'
import { catalogItems, type CatalogItem } from '@homepanel/schema'
import { DetailCatalogView, type CatalogDetailSelection } from '../DetailCatalogView'
import { addToDesign } from '../add-to-design'
import type { RegisteredDetail } from '../registry'
import { catalogItemPath, detailCatalogParams, type DetailCatalogParams } from '../route-params'

function selection(item: CatalogItem, { initialState, detail, mode, rows }: DetailCatalogParams): CatalogDetailSelection {
  const state = item.states.find(({ id }) => id === initialState)?.id ?? item.states[0].id
  return { item, state, detail, mode, rows }
}

export function DetailCatalog({ implementation, ...params }: DetailCatalogParams & { implementation: RegisteredDetail }) {
  const item = catalogItems.find(({ id }) => id === implementation.metadata.id)!
  const [selected, setSelected] = useState(() => selection(item, params))
  const [actualSize, setActualSize] = useState(false)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    function readLocation() {
      setSelected(selection(item, detailCatalogParams(new URLSearchParams(location.search))))
    }
    window.addEventListener('popstate', readLocation)
    return () => window.removeEventListener('popstate', readLocation)
  }, [item])

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const url = new URL(event.currentTarget.href)
    history.pushState(null, '', url)
    setSelected(selection(item, detailCatalogParams(url.searchParams)))
  }

  function updateState(state: string) {
    const url = new URL(location.href)
    url.searchParams.set('estado', state)
    history.replaceState(null, '', url)
    setSelected(selection(item, detailCatalogParams(url.searchParams)))
  }

  function closeDirect() {
    const url = new URL(location.href)
    url.searchParams.delete('vista')
    history.replaceState(null, '', url)
    setSelected(selection(item, detailCatalogParams(url.searchParams)))
  }

  const detailQuery = new URLSearchParams({ estado: selected.state, vista: 'detalle' })
  if (selected.mode) detailQuery.set('muestra', selected.mode)
  if (selected.rows) detailQuery.set('filas', String(selected.rows))

  return <>
    <DetailCatalogView key={selected.state} selected={selected} implementation={implementation}
      detailUrl={`${catalogItemPath(item.id)}?${detailQuery}`} updateState={updateState} closeDirect={closeDirect}
      navigate={navigate} actualSize={actualSize} toggleActualSize={() => setActualSize((value) => !value)} onAdd={() => {
        addToDesign(item.kind)
        setAdded(true)
      }} />
    {added && <p className="catalog-notice" role="status">{item.title} añadido al borrador. Vincúlalo con una entidad en el configurador.</p>}
  </>
}
