import type { MouseEventHandler } from 'react'
import { catalogItems, type CatalogItem } from '@homepanel/schema'
import { windowCatalogPath } from './route-params'

export function CatalogNavigation({ active, navigate }: {
  active: CatalogItem['id']
  navigate?: MouseEventHandler<HTMLAnchorElement>
}) {
  return <>
    <h1>Catálogo de componentes</h1>
    <nav className="catalog-items" aria-label="Componentes del catálogo">
      {catalogItems.map(({ id, title }) => <a key={id}
        href={id === 'ventana' ? windowCatalogPath : `/catalogo?entidad=${id}`}
        aria-current={id === active ? 'page' : undefined}
        onClick={id === 'ventana' ? undefined : navigate}>{title}</a>)}
    </nav>
  </>
}
