import { useMemo, useState } from 'react'
import { cardExamples, exampleDocument, homeFrame, readingCardProps, type Kind } from '@homepanel/schema'
import { catalogCard } from '@homepanel/design-system'
import { readingImages } from './preview/ReadingPreview'
import { persistWorkingCopy, useEditor } from './store/editor'
import './catalog.css'

const cards = [
  { type: 'light-card', title: 'Luz', values: ['Encendido', 'Apagado', '42 %', 'No disponible'] },
  { type: 'climate', title: 'Clima', values: ['Calefacción', 'Refrigeración', 'Ventilación', 'No disponible'] },
  { type: 'temperature', title: 'Temperatura', values: ['21 °C', '0 °C', 'No disponible', 'Sin conexión'] },
  { type: 'humidity', title: 'Humedad', values: ['48 %', '0 %', 'No disponible', 'Sin conexión'] },
] as const

export type GenericKind = (typeof cards)[number]['type']

export function GenericCatalogCard({ type }: { type: GenericKind }) {
  const add = useEditor((state) => state.addUnbound)
  const [values, setValues] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const item = useMemo(() => {
    const doc = exampleDocument()
    const samples = cardExamples(doc)
    const entries = [...samples.Dispositivos, ...samples.Lecturas]
    const definition = cards.find((card) => card.type === type)!
    const tile = entries.find((entry) => entry.tile.type === type)!.tile
    return { ...definition, tile: { ...tile, properties: { ...tile.properties, title: definition.title } }, frame: homeFrame(doc, doc.homePage) }
  }, [type])

  function addToDesign() {
    add(type as Kind)
    persistWorkingCopy()
    setNotice(`${item.title} añadido al borrador. Vincúlalo con una entidad en el configurador.`)
    window.setTimeout(() => { window.location.assign('/') }, 350)
  }

  return (
    <section className="catalog-item">
      {(() => {
        const Card = catalogCard(item.type)
        if (!Card) return null
        const cardProps = readingCardProps(item.tile, item.frame)
        const value = values[item.type] ?? item.values[0]
        return <>
          <div className="catalog-item-head"><div><h2>{item.title}</h2><p>Componente genérico</p></div><button className="catalog-add" onClick={addToDesign}>Añadir al diseño</button></div>
          <div className="catalog-preview"><Card {...cardProps} bounds={{ left: 0, top: 0, width: 420, height: 150 }} label={item.title} value={value} images={readingImages} /></div>
          <div className="catalog-controls">
            <label>Estado de muestra
              <select value={value} onChange={(event) => setValues((current) => ({ ...current, [item.type]: event.target.value }))}>
                {item.values.map((sample) => <option key={sample}>{sample}</option>)}
              </select>
            </label>
            {(item.type === 'light-card' || item.type === 'climate') && <button onClick={() => setValues((current) => ({ ...current, [item.type]: item.type === 'light-card' ? current[item.type] === 'Encendido' ? 'Apagado' : 'Encendido' : current[item.type] === 'Calefacción' ? 'Refrigeración' : 'Calefacción' }))}>{item.type === 'light-card' ? 'Cambiar encendido' : 'Cambiar modo'}</button>}
          </div>
        </>
      })()}
      {notice && <p className="catalog-notice" role="status">{notice}</p>}
    </section>
  )
}
