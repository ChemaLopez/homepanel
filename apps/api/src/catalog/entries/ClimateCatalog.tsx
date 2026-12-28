import { ClimateDetail, ClimateFixture, ClimateMetadata, ClimateTile, normalizeClimateState } from '../../entities/climate/index.ts'
import { createDetailAdapter } from '../views/create-detail-adapter'
import type { InteractivePreviewFilters } from '../catalog-route'
import { InteractiveCardCatalog } from '../views/InteractiveCardCatalog'

const adapter = createDetailAdapter({ metadata: ClimateMetadata, fixture: ClimateFixture, normalizeState: normalizeClimateState,
  Tile: ClimateTile, Detail: ClimateDetail })

/** Configura la ficha de Clima con la muestra y las vistas de su módulo de entidad. */
export function ClimateCatalog(params: InteractivePreviewFilters) {
  return <InteractiveCardCatalog {...params} adapter={adapter} />
}
