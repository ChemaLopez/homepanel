import { catalogFixture } from '../shared/catalog-fixture.ts'
import { LightConfigSchema, LightMetadata } from './light.contract.ts'

export const LightFixture = catalogFixture(LightMetadata.id, LightConfigSchema)
