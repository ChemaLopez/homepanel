import { HumidityFixture, HumidityMetadata, HumidityTile, normalizeHumidityState } from '../../entities/humidity/index.ts'
import { addToDesign } from '../add-to-design.ts'
import type { TileCatalogParams } from '../route-params.ts'
import { TileCatalog } from './TileCatalog.tsx'

export function HumidityCatalog(params: TileCatalogParams) {
  return <TileCatalog {...params} metadata={HumidityMetadata} fixture={HumidityFixture}
    normalizeState={normalizeHumidityState} Tile={HumidityTile} onAdd={addToDesign} />
}
