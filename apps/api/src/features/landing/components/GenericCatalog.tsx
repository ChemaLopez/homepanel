import type { Kind } from '@homepanel/schema'
import { Catalog } from './Catalog'
import { persistWorkingCopy, useEditor } from './store/editor'

export function StudioCatalog() {
  function addToDesign(kind: Kind) {
    useEditor.getState().addUnbound(kind)
    persistWorkingCopy()
    window.setTimeout(() => window.location.assign('/'), 350)
  }

  return <Catalog onAdd={addToDesign} />
}
