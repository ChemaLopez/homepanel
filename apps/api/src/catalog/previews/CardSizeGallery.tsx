import type { ReactNode } from 'react'
import type { EntityMetadata } from '../../entities/shared/index.ts'
import { automaticSamples, featuredSamples, gridRows, gridSamples, type CatalogMode, type CatalogSize, type GridRow } from './card-preview-sizes'
import { CardPreview } from './CardPreview'

type GalleryProps = {
  sizes: EntityMetadata['sizes']
  mode?: CatalogMode
  rows?: GridRow
  showFeatured?: boolean
  fitsContent?: (sample: CatalogSize) => boolean
  renderCard: (sample: CatalogSize) => ReactNode
}

/** Muestra las medidas admitidas por la entidad y reserva una vista previa por tamaño. */
export function CardSizeGallery({ sizes, mode, rows, showFeatured = true, fitsContent, renderCard }: GalleryProps) {
  function fits(sample: CatalogSize) {
    return sample.columns >= sizes.columns.min && sample.columns <= sizes.columns.max &&
      sample.rows >= sizes.rows.min && sample.rows <= sizes.rows.max && (!fitsContent || fitsContent(sample))
  }
  const groups = gridRows.map(row => ({ row, samples: gridSamples(row).filter(fits) })).filter(group => group.samples.length)
  const count = groups.reduce((sum, group) => sum + group.samples.length, 0)
  const automatic = automaticSamples.filter(sample => fits(sample) && sizes.automatic.some(id => id === sample.id))

  function group(samples: CatalogSize[], capture: string) {
    return <div className="catalog-specimens" data-capture={capture}>
      {samples.map(sample => <CardPreview key={sample.id} sample={sample}>{renderCard(sample)}</CardPreview>)}
    </div>
  }

  return <section className="catalog-surface" aria-label="Tamaños del componente">
    {mode !== 'automatico' && <>
      <details className="catalog-sizes" open={mode === 'personalizados' || rows !== undefined}>
        <summary>Ver los {count} tamaños personalizados</summary>
        {groups.filter(group => !rows || group.row === rows).map(({ row, samples }) => <section key={row}>
          <h4>{row} {row === 1 ? 'fila' : 'filas'}</h4>
          {group(samples, `personalizados-${row}`)}
        </section>)}
      </details>
      {showFeatured && !rows && group(featuredSamples.filter(fits), 'muestras-personalizadas')}
    </>}
    {mode !== 'personalizados' && group(automatic, 'automatico')}
  </section>
}
