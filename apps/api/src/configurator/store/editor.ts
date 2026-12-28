import { create } from 'zustand'
import {
  component,
  homeComponents,
  includeFavorites,
  relocate,
  compatible,
  definitions,
  fits,
  panelDocument,
  workingPanelDocument,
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
  pages: [{ id: 'home', name: 'Inicio', components: [] }],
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
  move: (tile: Component, target?: string) => void
  add: (kind: Kind, unbound?: boolean) => void
  addUnbound: (kind: Kind) => void
  inventory: (selection: PanelConfig) => void
  generateHome: (hasTasks: boolean) => void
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
  move(tile, target) {
    const { doc, edit } = get()
    const result = relocate(doc, tile, target)
    if (!result) return set({ note: 'No hay espacio en las 64 páginas' })
    if (
      target &&
      result.page !== target &&
      !confirm('No cabe en esa página. ¿Crear otra para esta tarjeta?')
    )
      return
    edit(result.doc, tile.id, result.page)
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
    ) {
      const current = p.components.find((c) => c.id === id)!
      const { columns, rows } = patch.layout
      if (
        (columns > current.layout.columns || rows > current.layout.rows) &&
        fits({ ...patch.layout, column: 0, row: 0 }, []) &&
        confirm('La tarjeta no cabe aquí. ¿Buscar otro hueco o crear una página para este tamaño?')
      )
        return get().move({ ...current, ...patch })
      return set({ note: 'No hay espacio en esa posición' })
    }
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
  add(type, unbound = false) {
    const { doc, page, edit } = get()
    const p = doc.pages.find((p) => p.id === page)!
    const used = p.components.map((c) => c.layout)
    const layout = vacant(used)
    const [label, domain] = definitions[type]
    const device = unbound ? undefined : doc.selection.devices.find((e) => compatible(type, e))
    const entityId = type === 'todo' ? doc.selection.todo : device?.id
    if ((domain && !entityId && !unbound) || (type === 'room' && !doc.selection.devices.length))
      return set({ note: 'Selecciona entidades en Inventario' })
    const target =
      type === 'room'
        ? doc.selection.devices[0]?.areaId
        : type === 'navigation'
          ? (doc.pages.find((x) => x !== p)?.id ?? page)
          : undefined
    const title = (
      ['printer', 'router', 'vacuum'].includes(type)
        ? (device?.deviceName ?? label)
        : type === 'room'
          ? doc.selection.devices[0]?.area
          : (device?.name ?? label)
    )?.slice(0, 96)
    const c = component.parse({
      id: crypto.randomUUID(),
      type,
      version: 1,
      layout: layout ?? vacant([]),
      properties: { title: device?.name ?? label, target },
      bindings: entityId ? { entity: { entityId } } : {},
    })
    if (!layout) return get().move(c)
    edit(
      {
        ...doc,
        pages: doc.pages.map((x) => (x === p ? { ...p, components: [...p.components, c] } : x)),
      },
      c.id,
    )
  },
  addUnbound(type) {
    get().add(type, true)
  },
  generateHome(hasTasks) {
    const { doc, edit } = get()
    const components = homeComponents(doc.selection, hasTasks)
    if (!components.length) return set({ note: 'Selecciona equipos en Inventario' })
    const pages = doc.pages.map((p) => (p.id === doc.homePage ? { ...p, components } : p))
    edit(includeFavorites({ ...doc, pages, homeStyle: 'minimal' }), '', doc.homePage)
  },
  inventory(selection) {
    const { doc, edit } = get()
    const pages = doc.pages.map((p) => ({
      ...p,
      components: p.components.flatMap((c) => {
        const b = source(c)
        if (!b)
          return c.type === 'room' &&
            !selection.devices.some((d) => d.areaId === c.properties.target)
            ? []
            : [c]
        const prev = doc.selection.devices.find((e) => e.id === b.entityId)
        const entityId =
          c.type === 'todo'
            ? selection.todo
            : selection.devices.find((e) => (prev?.key ? prev.key === e.key : e.id === b.entityId))
                ?.id
        return entityId ? [{ ...c, bindings: { entity: { ...b, entityId } } }] : []
      }),
    }))
    const next = { ...doc, pages, selection }
    edit(doc.homeStyle || pages.some((p) => p.components.length) ? includeFavorites(next) : next)
  },
}))

const workingCopyKey = 'homepanel:working-copy'
export function persistWorkingCopy() {
  if (typeof window === 'undefined') return
  const { doc, page } = useEditor.getState()
  window.sessionStorage.setItem(workingCopyKey, JSON.stringify({ doc, page }))
}

export function restoreWorkingCopy() {
  if (typeof window === 'undefined') return false
  try {
    const raw = window.sessionStorage.getItem(workingCopyKey)
    if (!raw) return false
    const saved = JSON.parse(raw) as { doc: unknown; page?: string }
    const doc = workingPanelDocument.parse(saved.doc)
    useEditor.setState({ doc, page: doc.pages.some((page) => page.id === saved.page) ? saved.page! : doc.homePage, selected: undefined, note: 'Cambios sin guardar' })
    return true
  } catch {
    window.sessionStorage.removeItem(workingCopyKey)
    return false
  }
}

if (typeof window !== 'undefined') {
  restoreWorkingCopy()
  useEditor.subscribe((state) => {
    if (state.note === 'Cambios sin guardar') {
      persistWorkingCopy()
    } else if (state.note.startsWith('Guardado') || state.note.startsWith('Revisión')) {
      window.sessionStorage.removeItem(workingCopyKey)
    }
  })
}
