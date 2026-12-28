import { LightDetail, LightFixture, LightMetadata, LightTile, normalizeLightState } from '../../entities/light/index.ts'
import { registerDetail } from '../registry'
import type { DetailCatalogParams } from '../route-params'
import { DetailCatalog } from './DetailCatalog'

const implementation = registerDetail({ metadata: LightMetadata, fixture: LightFixture, normalizeState: normalizeLightState,
  Tile: LightTile, Detail: LightDetail })

export function LightCatalog(params: DetailCatalogParams) {
  return <DetailCatalog {...params} implementation={implementation} />
}
