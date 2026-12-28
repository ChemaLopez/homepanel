import { RouterFixture, RouterMetadata, RouterTile, normalizeRouterState, routerArt } from '../../entities/router/index.ts'
import { panelImages } from '../../ui/panel/panelImages'
import { TileCatalog } from './TileCatalog'
import type { TileCatalogParams } from '../route-params'

const images = { ...panelImages, hero_router: routerArt }

export function RouterCatalog(params: TileCatalogParams) {
  return <TileCatalog {...params} metadata={RouterMetadata} fixture={RouterFixture}
    normalizeState={normalizeRouterState} Tile={RouterTile} images={images} />
}
