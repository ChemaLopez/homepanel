import { cards } from './domain/card.ts'
import { isProfile } from './domain/appliance.ts'
import { pageOrder, fits, vacant } from './layout.ts'
import { colors } from './colors.ts'
import { component, compatible, source, type Component, type Kind } from './components.ts'
import type { PanelDocument } from './document.ts'
import type { PanelConfig } from './domain/panel.ts'
import { rooms } from './domain/room.ts'

/** Respetar los huecos de los equipos ausentes y el orden elegido en Inventario. */
export function homeComponents(
  selection: PanelConfig,
  hasTasks: boolean,
  previous: Component[] = [],
) {
  const result: Component[] = []
  function tile(type: Kind, title: string, accentColor: string, column: number, row: number) {
    const existing = previous.find((c) => c.type === type)
    const entityId =
      (existing && source(existing)?.entityId) ??
      (type === 'todo'
        ? hasTasks
          ? selection.todo
          : undefined
        : selection.devices.find(
            (d) => compatible(type, d) && !d.diagnostic && (row !== 0 || d.kind || d.unit),
          )?.id)
    if (!entityId) return
    result.push(
      component.parse({
        id: existing?.id ?? crypto.randomUUID(),
        type,
        version: 1,
        layout: { column, row, columns: row === 0 ? 4 : 2, rows: row === 0 ? 2 : 1 },
        properties: existing?.properties ?? { title, accentColor },
        bindings: existing?.bindings ?? { entity: { entityId } },
      }),
    )
  }
  tile('temperature', 'Temperatura', colors.temperature, 0, 0)
  tile('humidity', 'Humedad', colors.humidity, 4, 0)
  for (const [i, room] of rooms(selection.devices).slice(0, 4).entries()) {
    const existing = previous.find((c) => c.type === 'room' && c.properties.target === room.id)
    const icon = /salón|salon|living/i.test(room.name)
      ? 'living'
      : /cocina|kitchen/i.test(room.name)
        ? 'kitchen'
        : /dormitorio|habitación|bed/i.test(room.name)
          ? 'bed'
          : /terraza|patio|terrace/i.test(room.name)
            ? 'terrace'
            : undefined
    result.push(
      component.parse({
        id: existing?.id ?? crypto.randomUUID(),
        type: 'room',
        version: 1,
        layout: { column: i * 2, row: 2, columns: 2, rows: 1 },
        properties: {
          title: room.name.slice(0, 96),
          target: room.id,
          roomIcon: icon,
          ...existing?.properties,
        },
      }),
    )
  }
  tile('light-card', 'Luces', colors.light, 0, 3)
  tile('climate', 'Clima', colors.climate, 2, 3)
  tile('switch', 'Enchufe', colors.switch, 4, 3)
  tile('todo', 'Tareas', colors.tasks, 6, 3)
  return result
}

/** Solo se aplica al abrir la última revisión. Historial siempre recupera la distribución original. */
export function upgradeHome(doc: PanelDocument): PanelDocument {
  if (doc.homeStyle) return includeFavorites(doc)
  if (!doc.selection.devices.length) {
    // Solo sustituir la bienvenida original si aún no hay equipos elegidos.
    const home = doc.pages.find((page) => page.id === doc.homePage)!
    if (home.components.map((c) => c.id).join(',') !== 'welcome,clock,tasks') return doc
    return { ...doc, pages: doc.pages.map((p) => (p === home ? { ...p, components: [] } : p)) }
  }
  const pages = doc.pages.map((page) => {
    if (page.id !== doc.homePage) return page
    const hasTasks =
      doc.selection.todo !== 'todo.home' || page.components.some((c) => c.type === 'todo')
    return { ...page, components: homeComponents(doc.selection, hasTasks, page.components) }
  })
  return includeFavorites({ ...doc, pages, homeStyle: 'minimal' })
}

// Buscar primero en la página elegida y mantener el tamaño incluso al crear otra.
export function relocate(doc: PanelDocument, tile: Component, target?: string) {
  const pages = doc.pages.map((p) => ({
    ...p,
    components: p.components.filter((c) => c.id !== tile.id),
  }))
  const candidates =
    target !== undefined
      ? pages.filter((p) => p.id === target)
      : pageOrder(doc).map((id) => pages.find((p) => p.id === id)!)
  for (const p of candidates) {
    const used = p.components.map((c) => c.layout)
    const { columns, rows } = tile.layout
    const layout = target && fits(tile.layout, used) ? tile.layout : vacant(used, columns, rows)
    if (!layout) continue
    p.components.push({ ...tile, layout })
    return { doc: { ...doc, pages }, page: p.id }
  }
  if (pages.length >= 64) return
  const page = crypto.randomUUID()
  pages.push({
    id: page,
    name: 'Página ' + (pages.length + 1),
    components: [{ ...tile, layout: { ...tile.layout, column: 0, row: 0 } }],
  })
  return { doc: { ...doc, pages }, page }
}

export function includeFavorites(doc: PanelDocument) {
  const represented = new Set(
    doc.pages.flatMap((p) => p.components.map((c) => source(c)?.entityId)),
  )
  for (const card of cards(doc.selection)) {
    if (!card.favorite || card.device.entities.some((d) => represented.has(d.id))) continue
    const type = isProfile(card.kind) ? card.kind : 'device'
    const d = card.controls.find((d) => compatible(type, d)) ?? card.primary.entity
    const tile = component.parse({
      type,
      id: crypto.randomUUID(),
      version: 1,
      layout: { column: 0, row: 0, columns: 2, rows: type === 'router' ? 2 : 1 },
      properties: { title: card.name.slice(0, 96) },
      bindings: { entity: { entityId: d.id } },
    })
    doc = relocate(doc, tile)?.doc ?? doc
  }
  return doc
}
