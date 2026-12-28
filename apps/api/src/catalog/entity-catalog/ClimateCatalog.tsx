import { ClimateDetail, ClimateFixture, ClimateMetadata, ClimateTile, normalizeClimateState } from '../../entities/climate/index.ts'
import { registerDetail } from '../registry'
import type { DetailCatalogParams } from '../route-params'
import { DetailCatalog } from './DetailCatalog'

const implementation = registerDetail({ metadata: ClimateMetadata, fixture: ClimateFixture, normalizeState: normalizeClimateState,
  Tile: ClimateTile, Detail: ClimateDetail })

export function ClimateCatalog(params: DetailCatalogParams) {
  return <DetailCatalog {...params} implementation={implementation} />
}
