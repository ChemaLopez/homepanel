import { useEffect, useRef, type ReactNode } from 'react'
import { type PanelDocument } from '@homepanel/schema'
import { PanelFaces } from '../../panel-preview/PanelFaces'
import { PreviewScale } from './PreviewScale'

/** Presenta el detalle sobre la pantalla 7B simulada, le da el foco y admite el cierre con Escape. */
export function PanelDetailPreview({ doc, title, offline, close, children }: {
  doc: PanelDocument
  title: string
  offline: boolean
  close: () => void
  children: ReactNode
}) {
  const region = useRef<HTMLDivElement>(null)
  useEffect(() => {
    region.current?.focus({ preventScroll: true })
    region.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  return <section className="catalog-detail-section" aria-label="Vista de detalle">
    <PreviewScale width={1024}>
      <div className="catalog-panel" data-capture="panel">
        <div className="catalog-panel-header" aria-hidden="true"><span>HomePanel</span><span>27/12/2026　16:48</span><span>Vista local</span></div>
        <div className="catalog-panel-content">
          <div className="catalog-panel-context" aria-hidden="true" inert>
            <PanelFaces doc={doc} config={doc.selection} tab={1} offline={offline} />
          </div>
          <button type="button" className="catalog-panel-dismiss" tabIndex={-1} aria-label="Cerrar detalle" onClick={close} />
          <div className="catalog-panel-detail" ref={region} role="dialog" tabIndex={-1} aria-label={'Detalle de ' + title}
            onKeyDown={(event) => { if (event.key === 'Escape') close() }}>
            {children}
          </div>
        </div>
        <div className="catalog-panel-nav" aria-hidden="true">
          {['Inicio', 'Habitaciones', 'Tareas', 'Ajustes'].map((tab, index) => <span key={tab}
            className={index === 1 ? 'catalog-panel-active' : undefined}>{tab}</span>)}
        </div>
      </div>
    </PreviewScale>
  </section>
}
