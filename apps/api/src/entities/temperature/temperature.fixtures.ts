import { catalogFixture } from '../shared/catalog-fixture.ts'
import { TemperatureConfigSchema, TemperatureMetadata } from './temperature.contract.ts'

export const TemperatureFixture = catalogFixture(TemperatureMetadata.id, TemperatureConfigSchema)
