import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { appearance, colors, homeFrame, type PanelDocument } from '@homepanel/schema'
import { ReadingTile, catalogCard } from '@homepanel/design-system'
import { ReadingPreview } from './preview/ReadingPreview'
import { panelImages } from './preview/panelImages'
import { PanelFaces } from './preview/PanelFaces'
import type { Surface } from './catalog-sizes'

/** Conserva los píxeles lógicos y reduce la muestra solo cuando falta ancho. */
export function CatalogScale({ width, children }: { width: number; children: ReactNode }) {
  return <div className="catalog-scale" style={{ '--sample-width': `${width}px` } as CSSProperties}>
    <div className="catalog-scale-content">{children}</div>
  </div>
}

export function CatalogPanel({ doc, title, surface, offline, close, children }: {
  doc: PanelDocument
  title: string
  surface: Surface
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
    <CatalogScale width={1024}>
      <div className="catalog-panel" data-capture="panel">
        <div className="catalog-panel-header" aria-hidden="true"><span>HomePanel</span><span>27/12/2026　16:48</span><span>Vista local</span></div>
        <div className="catalog-panel-content">
          <div className="catalog-panel-context" aria-hidden="true" inert>
            {surface === 'inicio' ? <CatalogHomeContext doc={doc} offline={offline} />
              : <PanelFaces doc={doc} config={doc.selection} tab={1} offline={offline} />}
          </div>
          <button type="button" className="catalog-panel-dismiss" tabIndex={-1} aria-label="Cerrar detalle" onClick={close} />
          <div className="catalog-panel-detail" ref={region} role="dialog" tabIndex={-1} aria-label={'Detalle de ' + title}
            onKeyDown={(event) => { if (event.key === 'Escape') close() }}>
            {children}
          </div>
        </div>
        <div className="catalog-panel-nav" aria-hidden="true">
          {['Inicio', 'Habitaciones', 'Tareas', 'Ajustes'].map((tab, index) => <span key={tab}
            className={(surface === 'inicio' ? 0 : 1) === index ? 'catalog-panel-active' : undefined}>{tab}</span>)}
        </div>
      </div>
    </CatalogScale>
  </section>
}

function CatalogHomeContext({ doc, offline }: { doc: PanelDocument; offline: boolean }) {
  const page = doc.pages.find((entry) => entry.id === doc.homePage)!
  const frame = homeFrame(doc, page.id)
  const scene = { ...doc, selection: { ...doc.selection, devices: doc.selection.devices.map((entity) =>
    entity.id === 'sensor.ambiente' ? { ...entity, state: '0' } : entity) } }
  return page.components.map((tile) => {
    if (catalogCard(tile.type)) return <ReadingPreview key={tile.id} tile={tile} doc={scene} offline={offline} />
    if (tile.type !== 'room') return null
    const style = appearance(tile, frame)
    const face = style.face
    return face?.picture ? <ReadingTile key={tile.id} {...style} face={{ ...face, picture: face.picture }}
      colors={colors} columns={tile.layout.columns} accent={colors.primary} images={panelImages} /> : null
  })
}
