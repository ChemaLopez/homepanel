import { z } from 'zod'
import { cards, versionTwo } from './domain/card.ts'
import type { PanelConfig } from './domain/panel.ts'
import { validate } from './validate.ts'
import { compatible, component, definitions, identifier, source, type Component } from './components.ts'
import { fits, vacant } from './layout.ts'
import { discover } from './catalog.ts'

const legacy = z.custom<PanelConfig>((value) => {
  try {
    validate(value)
    return true
  } catch {
    return false
  }
}, 'Selección de entidades inválida')
const page = z.object({
  id: identifier,
  name: z.string().trim().min(1).max(64),
  components: z.array(component).max(32),
})
const base = z.object({
  version: z.literal(3),
  id: identifier,
  name: z.string().trim().min(1).max(96),
  hardware: z.literal('waveshare-7b'),
  homePage: identifier,
  pages: z.array(page).min(1).max(64),
  selection: legacy.optional(),
})

/** Un documento mínimo también puede declarar solo los enlaces, sin inventario previo. */
export const panelDocument = base
  .transform((d) => {
    if (d.selection) return { ...d, selection: d.selection }
    const ids = new Set(
      d.pages.flatMap((p) =>
        p.components.flatMap((c) => Object.values(c.bindings).map((b) => b.entityId)),
      ),
    )
    const entities = discover(
      [...ids].map((entity_id) => ({ entity_id, state: 'unknown' })),
      [],
      [],
      [],
    )
    return {
      ...d,
      selection: {
        version: 2,
        todo: entities.find((e) => e.domain === 'todo')?.id ?? 'todo.home',
        devices: entities.filter((e) => e.domain !== 'todo'),
      } as PanelConfig,
    }
  })
  .superRefine((d, ctx) => {
    const error = (message: string) => ctx.addIssue({ code: 'custom', message })
    const pages = new Set(d.pages.map((p) => p.id))
    const ids = new Set<string>()
    if (pages.size !== d.pages.length || !pages.has(d.homePage))
      error('Revisa Inicio y los identificadores de página')
    for (const p of d.pages) {
      const used = []
      for (const c of p.components) {
        if (ids.has(c.id)) error('Componente duplicado')
        ids.add(c.id)
        if (!fits(c.layout, used)) error('Hay componentes solapados o fuera de pantalla')
        used.push(c.layout)
        const domain = definitions[c.type][1]
        const b = source(c)
        const entity = d.selection.devices.find((e) => e.id === b?.entityId)
        if (
          Object.keys(c.bindings).length !== (domain ? 1 : 0) ||
          (domain === 'todo'
            ? b?.entityId !== d.selection.todo
            : domain && (!entity || !compatible(c.type, entity)))
        )
          error('Vinculación incompatible con ' + c.type)
        if (
          b?.attribute &&
          (b.attribute === 'brightness' ? entity?.domain !== 'light' : entity?.domain !== 'climate')
        )
          error('Atributo incompatible')
        if (c.type === 'navigation' && !pages.has(c.properties.target ?? ''))
          error('Falta la página de destino')
        if (c.type === 'room' && !d.selection.devices.some((e) => e.areaId === c.properties.target))
          error('Habitación desconocida')
      }
    }
  })
export type PanelDocument = z.infer<typeof panelDocument>

/** Conserva la selección completa en Habitaciones y reparte los favoritos por páginas. */
export function migrateDocument(input: unknown, id = 'homepanel'): PanelDocument {
  if ((input as { version?: number })?.version === 3) return panelDocument.parse(input)
  const selection = versionTwo(legacy.parse(input))
  const pages = [{ id: 'home', name: 'Inicio', components: [] as Component[] }]
  for (const [i, card] of cards(selection)
    .filter((c) => c.favorite)
    .entries()) {
    let p = pages.at(-1)!
    // Reservar las dos últimas celdas para recorrer los favoritos.
    if (p.components.length === 15) {
      const next = 'favorites-' + pages.length
      p.components.push(
        component.parse({
          id: 'nav-' + i,
          type: 'navigation',
          version: 1,
          layout: vacant(p.components.map((c) => c.layout)),
          properties: { title: 'Siguiente', target: next },
        }),
      )
      p = { id: next, name: 'Favoritos ' + (pages.length + 1), components: [] }
      pages.push(p)
    }
    p.components.push(
      component.parse({
        id: 'card-' + i,
        type: 'device',
        version: 1,
        layout: vacant(p.components.map((c) => c.layout)),
        bindings: { entity: { entityId: card.primary.entity.id } },
        properties: { title: card.name.slice(0, 96) },
      }),
    )
  }
  if (pages.length > 1) {
    const last = pages.at(-1)!
    last.components.push(
      component.parse({
        id: 'return-home',
        type: 'navigation',
        version: 1,
        layout: vacant(last.components.map((c) => c.layout)),
        properties: { title: 'Inicio', target: 'home' },
      }),
    )
  }
  return panelDocument.parse({
    id,
    name: 'HomePanel',
    version: 3,
    hardware: 'waveshare-7b',
    homePage: 'home',
    pages,
    selection,
  })
}

/** Las lecturas instantáneas pertenecen a la simulación, nunca al historial. */
export function snapshot(d: PanelDocument) {
  const transient = new Set(
    'state current_humidity current_position current_tilt_position preset_mode percentage oscillating direction temperature current_temperature hvac_action fan_mode brightness rgb_color color_temp_kelvin effect missing'.split(
      ' ',
    ),
  )
  const devices = d.selection.devices.map((device) =>
    Object.fromEntries(Object.entries(device).filter(([k]) => !transient.has(k))),
  )
  return panelDocument.parse({ ...d, selection: { ...d.selection, devices } })
}
