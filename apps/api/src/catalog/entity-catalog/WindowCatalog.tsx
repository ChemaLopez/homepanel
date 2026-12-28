import { WindowFixture, WindowMetadata, WindowTile, normalizeWindowState } from '../../entities/window/index.ts'
import { TileCatalog } from './TileCatalog'
import type { TileCatalogParams } from '../route-params'

export function WindowCatalog(params: TileCatalogParams) {
  return <TileCatalog {...params} metadata={WindowMetadata} fixture={WindowFixture} normalizeState={normalizeWindowState}
    Tile={WindowTile} showFeatured={false} />
}
