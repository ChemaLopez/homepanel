import { catalogFixture } from '../shared/catalog-fixture.ts'
import { WindowConfigSchema, WindowMetadata } from './window.contract.ts'

export const WindowFixture = catalogFixture(WindowMetadata.id, WindowConfigSchema)
