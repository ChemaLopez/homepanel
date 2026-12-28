import type { Kind } from '@homepanel/schema'
import { CatalogPage } from './catalog/CatalogPage'
import { persistWorkingCopy, useEditor } from './configurator/store/editor'

export function StudioCatalogPage() {
  function addToDesign(kind: Kind) {
    useEditor.getState().addUnbound(kind)
    persistWorkingCopy()
    window.setTimeout(() => window.location.assign('/'), 350)
  }

  return <CatalogPage onAdd={addToDesign} />
}
