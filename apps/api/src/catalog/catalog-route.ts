import type { CatalogItem } from '@homepanel/schema'
import { gridRows, type CatalogMode, type GridRow } from './previews/card-preview-sizes'

/** Devuelve la ruta canónica de la entidad dentro del catálogo. */
export function catalogItemPath(id: CatalogItem['id']) {
  return `/catalogo/${id}`
}

/** Filtros de muestra admitidos por las siete fichas. */
export type PreviewFilters = {
  initialState: string | null
  mode?: CatalogMode
  rows?: GridRow
}

/** Lee el estado de muestra y los filtros de la galería para el primer renderizado de Astro. */
export function readPreviewFilters(search: URLSearchParams): PreviewFilters {
  const mode = search.get('muestra')
  return {
    initialState: search.get('estado'),
    mode: mode === 'personalizados' || mode === 'automatico' ? mode : undefined,
    rows: gridRows.find((row) => String(row) === search.get('filas')),
  }
}

/** Selección inicial de una ficha con controles interactivos. */
export type InteractivePreviewFilters = PreviewFilters & { detail: boolean }

/** Añade la apertura directa del detalle a los filtros de la ficha. */
export function readInteractivePreviewFilters(search: URLSearchParams): InteractivePreviewFilters {
  return { ...readPreviewFilters(search), detail: search.get('vista') === 'detalle' }
}
