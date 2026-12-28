import type { Kind } from '@homepanel/schema'
import { persistWorkingCopy, useEditor } from '../configurator/store/editor'

export function addToDesign(kind: Kind) {
  useEditor.getState().addUnbound(kind)
  persistWorkingCopy()
  window.setTimeout(() => window.location.assign('/'), 350)
}
