import { RouterFixture, RouterMetadata, RouterTile, normalizeRouterState, routerArt } from '../../entities/router/index.ts'
import { panelImages } from '../../panel-preview/panelImages'
import { ReadOnlyCardCatalog } from '../views/ReadOnlyCardCatalog'
import type { PreviewFilters } from '../catalog-route'

const images = { ...panelImages, hero_router: routerArt }

/** Configura la ficha de Router con la muestra y las vistas de su módulo de entidad. */
export function RouterCatalog(params: PreviewFilters) {
  return <ReadOnlyCardCatalog {...params} metadata={RouterMetadata} fixture={RouterFixture}
    normalizeState={normalizeRouterState} Tile={RouterTile} images={images} />
}
