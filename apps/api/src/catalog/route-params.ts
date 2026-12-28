import type { CatalogItem } from '@homepanel/schema'
import { gridRows, type CatalogMode, type GridRow } from './catalog-sizes'

const entityCatalogIds = ['luz', 'clima', 'ventana', 'temperatura', 'humedad', 'router', 'impresora'] as const satisfies readonly CatalogItem['id'][]

export function catalogItemPath(id: CatalogItem['id']) {
  return `/catalogo/${id}`
}

export function catalogRedirect(search: URLSearchParams) {
  const entity = search.get('entidad')
  const id = entityCatalogIds.find((value) => value === entity)
  const params = new URLSearchParams(search)
  params.delete('entidad')
  return {
    location: catalogItemPath(id ?? 'luz') + (params.size ? `?${params}` : ''),
    status: id ? 308 : 302,
  } as const
}

export type TileCatalogParams = {
  initialState: string | null
  mode?: CatalogMode
  rows?: GridRow
}

export function tileCatalogParams(search: URLSearchParams): TileCatalogParams {
  const surface = search.get('superficie')
  const mode = search.get('muestra') ?? (surface === 'habitaciones' ? 'personalizados' : surface)
  return {
    initialState: search.get('estado'),
    mode: mode === 'personalizados' || mode === 'automatico' ? mode : undefined,
    rows: gridRows.find((row) => String(row) === search.get('filas')),
  }
}

export type DetailCatalogParams = TileCatalogParams & { detail: boolean }

export function detailCatalogParams(search: URLSearchParams): DetailCatalogParams {
  return { ...tileCatalogParams(search), detail: search.get('vista') === 'detalle' }
}
