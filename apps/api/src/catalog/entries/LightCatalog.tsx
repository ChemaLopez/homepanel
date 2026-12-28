import { LightDetail, LightFixture, LightMetadata, LightTile, normalizeLightState } from '../../entities/light/index.ts'
import { createDetailAdapter } from '../views/create-detail-adapter'
import type { InteractivePreviewFilters } from '../catalog-route'
import { InteractiveCardCatalog } from '../views/InteractiveCardCatalog'

const adapter = createDetailAdapter({ metadata: LightMetadata, fixture: LightFixture, normalizeState: normalizeLightState,
  Tile: LightTile, Detail: LightDetail })

/** Configura la ficha de Luz con la muestra y las vistas de su módulo de entidad. */
export function LightCatalog(params: InteractivePreviewFilters) {
  return <InteractiveCardCatalog {...params} adapter={adapter} />
}
