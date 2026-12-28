import type { CSSProperties, ReactNode } from 'react'

/** Conserva los píxeles lógicos y reduce la muestra solo cuando falta ancho. */
export function PreviewScale({ width, children }: { width: number; children: ReactNode }) {
  return <div className="catalog-scale" style={{ '--sample-width': `${width}px` } as CSSProperties}>
    <div className="catalog-scale-content">{children}</div>
  </div>
}
