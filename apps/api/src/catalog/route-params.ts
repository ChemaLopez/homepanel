import { gridRows, type GridRow } from './catalog-sizes'

export const windowCatalogPath = '/catalogo/ventana'

export function windowCatalogRedirect(search: URLSearchParams) {
  if (search.get('entidad') !== 'ventana') return undefined

  const params = new URLSearchParams(search)
  params.delete('entidad')
  return windowCatalogPath + (params.size ? `?${params}` : '')
}

export type WindowCatalogParams = {
  initialState: string | null
  surface?: 'habitaciones' | 'automatico'
  rows?: GridRow
}

export function windowCatalogParams(search: URLSearchParams): WindowCatalogParams {
  const surface = search.get('superficie')
  return {
    initialState: search.get('estado'),
    surface: surface === 'habitaciones' || surface === 'automatico' ? surface : undefined,
    rows: gridRows.find((row) => String(row) === search.get('filas')),
  }
}
