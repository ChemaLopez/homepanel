import { catalogItems, type CatalogItem } from '@homepanel/schema'
import { catalogItemPath } from './catalog-route'

/** Enlaza las siete fichas e identifica la entidad abierta para lectores de pantalla. */
export function CatalogNavigation({ active }: { active: CatalogItem['id'] }) {
  return <>
    <h1>Catálogo de componentes</h1>
    <nav className="catalog-items" aria-label="Componentes del catálogo">
      {catalogItems.map(({ id, title }) => <a key={id} href={catalogItemPath(id)}
        aria-current={id === active ? 'page' : undefined}>{title}</a>)}
    </nav>
  </>
}
