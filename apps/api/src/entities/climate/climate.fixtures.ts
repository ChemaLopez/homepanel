import { catalogFixture } from '../shared/catalog-fixture.ts'
import { ClimateConfigSchema, ClimateMetadata } from './climate.contract.ts'

export const ClimateFixture = catalogFixture(ClimateMetadata.id, ClimateConfigSchema)
