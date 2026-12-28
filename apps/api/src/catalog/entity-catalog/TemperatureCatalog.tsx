import { TemperatureFixture, TemperatureMetadata, TemperatureTile, normalizeTemperatureState } from '../../entities/temperature/index.ts'
import { TileCatalog } from './TileCatalog'
import { addToDesign } from '../add-to-design.ts'
import type { TileCatalogParams } from '../route-params.ts'

export function TemperatureCatalog(params: TileCatalogParams) {
  return <TileCatalog {...params} metadata={TemperatureMetadata} fixture={TemperatureFixture}
    normalizeState={normalizeTemperatureState} Tile={TemperatureTile} minimumSize={{ width: 472, height: 180 }}
    onAdd={addToDesign} />
}
