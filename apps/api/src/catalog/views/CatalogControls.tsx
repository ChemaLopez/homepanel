import type { CatalogItem } from '@homepanel/schema'
import type { ReactNode } from 'react'

type ControlsProps = {
  item: CatalogItem
  state: string
  hasDetail?: boolean
  actualSize: boolean
  updateState: (id: string) => void
  toggleActualSize: () => void
  onAdd?: () => void
  children?: ReactNode
}

/** Reúne las acciones de una ficha. El selector solo cambia la muestra ficticia. */
export function CatalogControls({ item, state, hasDetail, actualSize, updateState, toggleActualSize, onAdd, children }: ControlsProps) {
  return <header className="catalog-item-head">
    <div><h2 id="catalog-item-heading">{item.title}</h2><p>{hasDetail ? 'Con detalle' : 'Solo lectura'} · Valores de ejemplo</p></div>
    <div className="catalog-controls">
      {children}
      <label>Estado de muestra <select value={state} onChange={event => updateState(event.target.value)}>
        {item.states.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <button type="button" aria-pressed={actualSize} onClick={toggleActualSize}>Escala 1:1</button>
      {onAdd && <button type="button" onClick={onAdd}>Añadir al diseño</button>}
    </div>
  </header>
}
