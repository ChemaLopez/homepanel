import type { Kind } from '@homepanel/schema'
import { persistWorkingCopy, useEditor } from '../configurator/store/editor'

/** Añade una tarjeta sin vincular y conserva la copia de trabajo antes de abrir el configurador. */
export function addCardToDraft(kind: Kind) {
  useEditor.getState().addUnbound(kind)
  persistWorkingCopy()
  window.setTimeout(() => window.location.assign('/'), 350)
}
