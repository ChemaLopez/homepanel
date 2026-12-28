import { catalogFixture } from '../shared/catalog-fixture.ts'
import { RouterConfigSchema, RouterMetadata } from './router.contract.ts'

export const RouterFixture = catalogFixture(RouterMetadata.id, RouterConfigSchema)
