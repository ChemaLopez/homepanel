import printerArt from '../../../../../firmware/assets/icons/panel/hero_printer.svg?url&no-inline'
import { panelImages } from '../../panel-preview/panelImages'
import type { PreviewFilters } from '../catalog-route'
import { ReadOnlyCardCatalog } from '../views/ReadOnlyCardCatalog'
import { PrinterFixture, PrinterMetadata, PrinterTile, normalizePrinterState } from '../../entities/printer/index.ts'

const images = { ...panelImages, hero_printer: printerArt }

/** Configura la ficha de Impresora con la muestra y las vistas de su módulo de entidad. */
export function PrinterCatalog(params: PreviewFilters) {
  return <ReadOnlyCardCatalog {...params} metadata={PrinterMetadata} fixture={PrinterFixture}
    normalizeState={normalizePrinterState} Tile={PrinterTile} images={images} />
}
