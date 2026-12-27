import { catalogExample, catalogItems, type CatalogItem, type Component } from './panel-contract.ts'

/** Fija los identificadores de escena para reproducir la muestra en SSR y en el navegador. */
export function catalogFixture<T extends Component>(id: CatalogItem['id'], config: { parse(value: unknown): T }) {
  const item = catalogItems.find((candidate) => candidate.id === id)!
  return (state: string) => {
    const example = catalogExample(item, state)
    const pages = example.doc.pages.map((page) => ({
      ...page,
      components: page.components.map((tile, index) => ({ ...tile, id: `muestra-${page.id}-${index + 1}` })),
    }))
    return { ...example, doc: { ...example.doc, pages }, tile: config.parse(example.tile) }
  }
}
