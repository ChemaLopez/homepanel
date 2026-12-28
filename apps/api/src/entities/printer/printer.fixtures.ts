import { catalogFixture } from '../shared/catalog-fixture.ts'
import { PrinterConfigSchema, PrinterMetadata } from './printer.contract.ts'

export const PrinterFixture = catalogFixture(PrinterMetadata.id, PrinterConfigSchema)
