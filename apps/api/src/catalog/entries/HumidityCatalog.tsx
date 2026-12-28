import { HumidityFixture, HumidityMetadata, HumidityTile, normalizeHumidityState } from '../../entities/humidity/index.ts'
import { addCardToDraft } from '../add-card-to-draft.ts'
import type { PreviewFilters } from '../catalog-route.ts'
import { ReadOnlyCardCatalog } from '../views/ReadOnlyCardCatalog.tsx'

/** Configura la ficha de Humedad con la muestra y las vistas de su módulo de entidad. */
export function HumidityCatalog(params: PreviewFilters) {
  return <ReadOnlyCardCatalog {...params} metadata={HumidityMetadata} fixture={HumidityFixture}
    normalizeState={normalizeHumidityState} Tile={HumidityTile} onAdd={addCardToDraft} />
}
