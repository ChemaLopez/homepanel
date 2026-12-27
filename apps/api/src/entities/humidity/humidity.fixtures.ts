import { catalogFixture } from '../shared/catalog-fixture.ts'
import { HumidityConfigSchema, HumidityMetadata } from './humidity.contract.ts'

export const HumidityFixture = catalogFixture(HumidityMetadata.id, HumidityConfigSchema)
