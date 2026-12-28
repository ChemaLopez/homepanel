import printerArt from '../../../../../firmware/assets/icons/studio/hero_printer.svg?url&no-inline'
import { panelImages } from '../../ui/panel/panelImages'
import type { TileCatalogParams } from '../route-params'
import { TileCatalog } from './TileCatalog'
import { PrinterFixture, PrinterMetadata, PrinterTile, normalizePrinterState } from '../../entities/printer/index.ts'
const images = { ...panelImages, hero_printer: printerArt }

export function PrinterCatalog(params: TileCatalogParams) {
  return <TileCatalog {...params} metadata={PrinterMetadata} fixture={PrinterFixture}
    normalizeState={normalizePrinterState} Tile={PrinterTile} images={images} />
}
