import type { ReactNode } from 'react'
import type { CatalogSize } from './card-preview-sizes'
import { PreviewScale } from './PreviewScale'

/** Encuadra una tarjeta e indica sus dimensiones lógicas en píxeles. */
export function CardPreview({ sample, children }: { sample: CatalogSize; children: ReactNode }) {
  const { id, label, bounds: { width, height } } = sample
  return <article className="catalog-specimen" data-size={id}>
    <header>
      <span>{label}</span><small>{width} × {height} px</small>
    </header>

    <PreviewScale width={width}>
      <div className="catalog-tile" style={{ height }}>{children}</div>
    </PreviewScale>
  </article>
}
