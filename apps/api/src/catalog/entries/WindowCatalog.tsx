import { WindowFixture, WindowMetadata, WindowTile, normalizeWindowState } from '../../entities/window/index.ts'
import { ReadOnlyCardCatalog } from '../views/ReadOnlyCardCatalog'
import type { PreviewFilters } from '../catalog-route'

/** Configura la ficha de Ventana con la muestra y las vistas de su módulo de entidad. */
export function WindowCatalog(params: PreviewFilters) {
  return <ReadOnlyCardCatalog {...params} metadata={WindowMetadata} fixture={WindowFixture} normalizeState={normalizeWindowState}
    Tile={WindowTile} showFeatured={false} />
}
