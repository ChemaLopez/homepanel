import { create } from 'zustand'
import {
  component,
  compatible,
  definitions,
  fits,
  panelDocument,
  source,
  vacant,
  type Kind,
  type Component,
  type PanelDocument,
} from '@homepanel/schema'
import type { PanelConfig } from '@homepanel/schema/domain/panel.ts'

const initial = panelDocument.parse({
  id: 'homepanel',
  name: 'Mi panel',
  version: 3,
  hardware: 'waveshare-7b',
  homePage: 'home',
  pages: [
    {
      id: 'home',
      name: 'Inicio',
      components: [
        {
          id: 'welcome',
          version: 1,
          type: 'text',
          properties: { title: 'Bienvenido a casa', accentColor: '#F1F6FF' },
          layout: { column: 0, row: 0, columns: 4, rows: 1 },
        },
        {
          id: 'clock',
          version: 1,
          type: 'clock',
          properties: { title: 'Hora local' },
          layout: { column: 4, row: 0, columns: 2, rows: 1 },
        },
        {
          id: 'tasks',
          version: 1,
          type: 'todo',
          properties: { title: 'Tareas', accentColor: '#FFC477' },
          bindings: { entity: { entityId: 'todo.home' } },
          layout: { column: 6, row: 0, columns: 2, rows: 1 },
        },
      ],
    },
  ],
})
type State = {
  doc: PanelDocument
  past: PanelDocument[]
  future: PanelDocument[]
  page: string
  selected?: string
  note: string
  edit: (doc: PanelDocument, selected?: string, page?: string) => void
  travel: (back: boolean) => void
  update: (id: string, patch: Partial<Component>) => void
  add: (kind: Kind) => void
  inventory: (selection: PanelConfig) => void
}
export const useEditor = create<State>((set, get) => ({
  doc: initial,
  page: 'home',
  past: [],
  future: [],
  note: '',
  edit(doc, selected = get().selected, page = get().page) {
    const prev = get()
    set({
      doc,
      selected,
      page,
      past: [...prev.past.slice(-79), prev.doc],
      future: [],
      note: 'Cambios sin guardar',
    })
  },
  travel(back) {
    const { past, future, doc, page } = get()
    const next = (back ? past : future).at(-1)
    if (next)
      set({
        doc: next,
        selected: undefined,
        page: next.pages.some((p) => p.id === page) ? page : next.homePage,
        past: back ? past.slice(0, -1) : [...past, doc],
        future: back ? [...future, doc] : future.slice(0, -1),
        note: 'Cambios sin guardar',
      })
  },
  update(id, patch) {
    const { doc, page, edit } = get()
    const p = doc.pages.find((p) => p.id === page)!
    if (
      patch.layout &&
      !fits(
        patch.layout,
        p.components.filter((c) => c.id !== id).map((c) => c.layout),
      )
    )
      return set({ note: 'No hay espacio en esa posición' })
    edit(
      {
        ...doc,
        pages: doc.pages.map((x) =>
          x === p
            ? { ...p, components: p.components.map((c) => (c.id === id ? { ...c, ...patch } : c)) }
            : x,
        ),
      },
      id,
    )
  },
  add(type) {
    const { doc, page, edit } = get()
    const p = doc.pages.find((p) => p.id === page)!
    const used = p.components.map((c) => c.layout)
    const layout = vacant(used) ?? vacant(used, 1)
    if (!layout) return set({ note: 'Página completa' })
    const [label, domain] = definitions[type]
    const device = doc.selection.devices.find((e) => compatible(type, e))
    const entityId = type === 'todo' ? doc.selection.todo : device?.id
    if ((domain && !entityId) || (type === 'room' && !doc.selection.devices.length))
      return set({ note: 'Selecciona entidades en Inventario' })
    const target =
      type === 'room'
        ? doc.selection.devices[0]?.areaId
        : type === 'navigation'
          ? (doc.pages.find((x) => x !== p)?.id ?? page)
          : undefined
    const title = (type === 'room' ? doc.selection.devices[0]?.area : (device?.name ?? label))?.slice(
      0,
      96,
    )
    const c = component.parse({
      id: crypto.randomUUID(),
      type,
      version: 1,
      layout,
      properties: { title, target },
      bindings: entityId ? { entity: { entityId } } : {},
    })
    edit(
      {
        ...doc,
        pages: doc.pages.map((x) => (x === p ? { ...p, components: [...p.components, c] } : x)),
      },
      c.id,
    )
  },
  inventory(selection) {
    const { doc, edit } = get()
    const pages = doc.pages.map((p) => ({
      ...p,
      components: p.components.flatMap((c) => {
        const b = source(c)
        if (!b)
          return c.type === 'room' && !selection.devices.some((d) => d.areaId === c.properties.target)
            ? []
            : [c]
        const prev = doc.selection.devices.find((e) => e.id === b.entityId)
        const entityId =
          c.type === 'todo'
            ? selection.todo
            : selection.devices.find((e) => (prev?.key ? prev.key === e.key : e.id === b.entityId))?.id
        return entityId ? [{ ...c, bindings: { entity: { ...b, entityId } } }] : []
      }),
    }))
    edit({ ...doc, pages, selection })
  },
}))
