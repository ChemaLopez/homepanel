import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { catalogCard, climateDetail, lightDetail, roomReadingFace } from '@homepanel/design-system'
import { exampleDocument, panelDocument, panelModel, readingCardProps, samplePage } from '@homepanel/schema'
import { generate } from '../apps/api/src/modules/generator/generate.ts'
import { readSettings } from '../apps/api/src/modules/generator/settings.ts'
import { persistWorkingCopy, restoreWorkingCopy, useEditor } from '../apps/api/src/features/landing/components/store/editor.ts'

test('El catálogo puede añadir componentes genéricos sin enlazarlos a una entidad', () => {
  const doc = panelDocument.parse({ id: 'draft', name: 'Borrador', version: 3, hardware: 'waveshare-7b', homePage: 'home', pages: [{ id: 'home', name: 'Inicio', components: [] }] })
  useEditor.setState({ doc, page: 'home', past: [], future: [], note: '', selected: undefined })
  for (const type of ['light-card', 'climate', 'temperature', 'humidity']) {
    useEditor.getState().addUnbound(type)
    const tile = useEditor.getState().doc.pages[0].components.at(-1)
    assert.equal(tile.type, type)
    assert.deepEqual(tile.bindings, {})
  }
})

test('El borrador genérico sobrevive a la navegación entre catálogo y configurador', () => {
  const values = new Map()
  globalThis.window = { sessionStorage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) } }
  try {
    const doc = panelDocument.parse({ id: 'draft', name: 'Borrador', version: 3, hardware: 'waveshare-7b', homePage: 'home', pages: [{ id: 'home', name: 'Inicio', components: [] }] })
    useEditor.setState({ doc, page: 'home', past: [], future: [], note: '', selected: undefined })
    useEditor.getState().addUnbound('light-card')
    persistWorkingCopy()
    useEditor.setState({ doc, page: 'home', note: '' })
    assert.equal(restoreWorkingCopy(), true)
    assert.equal(useEditor.getState().doc.pages[0].components[0].type, 'light-card')
    assert.deepEqual(useEditor.getState().doc.pages[0].components[0].bindings, {})
  } finally {
    delete globalThis.window
  }
})

test('Las tarjetas React y LVGL comparten las caras de Inicio en los 32 tamaños', () => {
  const doc = exampleDocument()
  for (const kind of ['light-card', 'temperature', 'humidity', 'climate']) {
    const source = doc.pages.flatMap((page) => page.components).find((card) => card.type === kind)
    assert(source, kind)
    for (let columns = 1; columns <= 8; columns++) {
      for (let rows = 1; rows <= 4; rows++) {
        const card = { ...source, layout: { column: 0, row: 0, columns, rows } }
        const sample = samplePage(doc, card)
        const props = readingCardProps(card)
        const view = catalogCard(kind)(props).props
        const html = renderToStaticMarkup(createElement(catalogCard(kind), { ...props, value: '0' }))
        const { fields } = panelModel(sample.selection, sample).records.find(({ table }) => table === 'components')
        assert(html.includes(view.label))
        assert.deepEqual(fields.slice(1, 5), Object.values(view.bounds))
        assert.equal(fields[15], Number.parseInt(view.background.slice(1), 16))
        assert.equal(fields[16], view.radius)
        assert.deepEqual(fields[17], view.face ? [
          view.face.left, view.face.textWidth, view.face.titleY, view.face.valueY,
          Number.parseInt(view.face.titleColor.slice(1), 16),
          Number.parseInt(view.face.valueColor.slice(1), 16),
          view.face.digits, view.face.iconX, view.face.iconY, { image: view.face.picture },
        ] : [])
      }
    }
  }
})

test('El proyecto 7B incluye las posiciones de los controles de los detalles React', () => {
  const yaml = generate(exampleDocument(), readSettings('firmware/settings.example.yaml'))
  for (const [view, layout] of [['light', lightDetail], ['climate', climateDetail]]) {
    for (const [name, bounds] of Object.entries(layout))
      assert(yaml.includes('hp::' + view + '_layout.' + name + ' = {' + bounds.join(',') + '};'), name)
  }
})

test('Las caras de Habitaciones proceden del contrato React en todos sus tamaños', () => {
  const doc = exampleDocument()
  for (const slots of [1, 2, 4]) {
    const styles = panelModel(doc.selection, doc, slots).records.filter(({ table }) => table === 'room_styles')
    let migrated = 0
    for (const { fields } of styles) {
      if (!fields[12].length) continue
      migrated++
      const [, , width, height, , , , illustrated] = fields
      assert.deepEqual(fields[12], Object.values(roomReadingFace(width, height, illustrated)))
    }
    assert(migrated >= 4)
  }
})
