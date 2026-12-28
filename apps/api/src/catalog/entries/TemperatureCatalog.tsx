import { TemperatureFixture, TemperatureMetadata, TemperatureTile, normalizeTemperatureState } from '../../entities/temperature/index.ts'
import { ReadOnlyCardCatalog } from '../views/ReadOnlyCardCatalog'
import { addCardToDraft } from '../add-card-to-draft.ts'
import type { PreviewFilters } from '../catalog-route.ts'

/** Configura la ficha de Temperatura con la muestra y las vistas de su módulo de entidad. */
export function TemperatureCatalog(params: PreviewFilters) {
  return <ReadOnlyCardCatalog {...params} metadata={TemperatureMetadata} fixture={TemperatureFixture}
    normalizeState={normalizeTemperatureState} Tile={TemperatureTile} minimumSize={{ width: 472, height: 180 }}
    onAdd={addCardToDraft} />
}
