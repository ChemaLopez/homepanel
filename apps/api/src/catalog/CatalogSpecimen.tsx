import type { CSSProperties, ReactNode } from 'react'
import type { CatalogSize } from './catalog-sizes'

/** Conserva los píxeles lógicos y reduce la muestra solo cuando falta ancho. */
export function CatalogScale({ width, children }: { width: number; children: ReactNode }) {
  return <div className="catalog-scale" style={{ '--sample-width': `${width}px` } as CSSProperties}>
    <div className="catalog-scale-content">{children}</div>
  </div>
}

export function CatalogSpecimen({ sample, children }: { sample: CatalogSize; children: ReactNode }) {
  const { id, label, bounds: { width, height } } = sample
  return <article className="catalog-specimen" data-size={id}>
    <header>
      <span>{label}</span><small>{width} × {height} px</small>
    </header>
    
    <CatalogScale width={width}>
      <div className="catalog-tile" style={{ height }}>{children}</div>
    </CatalogScale>
  </article>
}
