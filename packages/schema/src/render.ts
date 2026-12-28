import { pageOrder, pageFrame, roomLayout } from './layout.ts'
import { isProfile } from './domain/appliance.ts'
import { cards, cardLabels, cardIcons } from './domain/card.ts'
import { actuator, sensitive } from './domain/actuator.ts'
import { adapter, type Operation } from './domain/adapters.ts'
import { rooms } from './domain/room.ts'
import { title } from './domain/device.ts'
import type { PanelConfig } from './domain/panel.ts'
import { colors } from './colors.ts'
import { source } from './components.ts'
import type { PanelDocument } from './document.ts'
import { appearance, roomAppearance } from './appearance.ts'

export type Field = number | string | boolean | null | { image: string } | Field[]
type Table =
  | 'tracks'
  | 'areas'
  | 'items'
  | 'cards'
  | 'room_styles'
  | 'ambient_panels'
  | 'components'
  | 'add_climate'

// Las dos plataformas consumen en el mismo orden las estructuras de firmware/ui.
export function panelModel(config: PanelConfig, doc?: PanelDocument, roomSlots?: number) {
  const layout = cards(config)
  const records: { table: Table; fields: Field[] }[] = []
  const add = (table: Table, fields: Field[]) => records.push({ table, fields })
  const subscriptions: {
    item: number
    slot: number
    entity: string
    attribute: string | undefined
  }[] = []
  const pictures = new Map<string, { name: string; resize?: string | undefined }>()
  function imageSource(name?: string, resize?: number) {
    if (!name) return null
    const key = resize ? name + '_' + resize : name
    pictures.set(key, { name, resize: resize ? resize + 'x' + resize : undefined })
    return { image: key }
  }
  const hex = (color: string) => parseInt(color.slice(1), 16)
  const actions = new Map<string, Operation>()
  const groups = rooms(layout)
  const entities = new Map<string, { item: number; card: number }>()
  const boundAttributes = new Map<string, Set<string>>()
  for (const page of doc?.pages ?? [])
    for (const component of page.components) {
      const b = source(component)
      if (!b?.attribute) continue
      const names = boundAttributes.get(b.entityId) ?? new Set<string>()
      names.add(b.attribute)
      boundAttributes.set(b.entityId, names)
    }
  let panelIndex = 0
  let cardIndex = 0
  let index = 0
  for (const [area, group] of groups.entries()) {
    add('areas', [group.name])
    const placements = roomLayout(
      group.devices.map((c) => {
        const size = c.preferences.roomSize
        if (!size || c.kind !== 'router') return size
        return { columns: Math.max(2, size.columns), rows: Math.max(2, size.rows) }
      }),
      roomSlots,
    )
    add('tracks', [area, placements[0]!.total, pageFrame().stride])
    for (const [position, card] of group.devices.entries()) {
      const placement = placements[position]!
      const roomStyle = roomAppearance(card, position % 4, placement.count, placement.bounds)
      const { left, top, width, height } = roomStyle.bounds
      const indices = new Map(card.device.entities.map((d, i) => [d.id, index + i]))
      const ambient = card.readings.find(
        (r) => r.kind === 'temperature' && r.entity.domain === 'sensor',
      )
      for (const d of card.device.entities) {
        const climate = d.domain === 'climate'
        const { mask, fields, operations } = adapter(d, card.readings)
        entities.set(d.id, { item: index, card: cardIndex })
        // Un atributo enlazado desde Inicio puede estar oculto en la tarjeta de estancia.
        for (const name of boundAttributes.get(d.id) ?? [])
          fields[name === 'brightness' ? 0 : name === 'current_temperature' ? 1 : 4] = name
        for (const op of operations) actions.set(op.key, op)
        const low = d.domain === 'light' ? d.min : undefined
        const high = d.domain === 'light' ? d.max : undefined
        const min = low && Number.isSafeInteger(low) && low > 0 ? low : 2000
        const max =
          high && Number.isSafeInteger(high) && high > min ? high : Math.max(6500, min + 1)
        const args = [
          d.id,
          title(d),
          d.unit ?? '',
          d.kind ?? '',
          mask,
          min,
          max,
          d.domain === 'vacuum'
            ? d.speeds
            : actuator(d)
              ? d.presets
              : d.domain === 'light'
                ? d.effects
                : [],
          sensitive(d),
          actuator(d) ? d.percentageStep : 1,
          climate && ambient ? indices.get(ambient.entity.id)! : -1,
          d.metric ?? '',
        ]
        add('items', args)
        if (climate) add('add_climate', [d.min, d.max, d.step, d.modes, d.fans])
        for (const [slot, attribute] of [undefined, ...fields].entries()) {
          if (slot && !attribute) continue
          subscriptions.push({ item: index, slot, entity: d.id, attribute })
        }
        index++
      }
      const readings = card.readings.map((r) => {
        const slot =
          r.attribute === 'current_temperature' ? 2 : r.attribute === 'current_humidity' ? 5 : 0
        const label = slot || r.name !== title(r.entity) ? r.name : null
        const alert = r.batteryAlert ? indices.get(r.batteryAlert.id)! : -1
        return [
          indices.get(r.entity.id)!,
          slot,
          label,
          alert,
          r.fallback ? indices.get(r.fallback.id)! : -1,
        ]
      })
      const args = [
        area,
        card.favorite,
        card.name,
        cardLabels[card.kind],
        cardIcons[card.kind],
        card.kind === 'strip' && !card.preferences.primary,
        card.readings.indexOf(card.primary),
        card.controls.length === 1 ? indices.get(card.controls[0]!.id)! : -1,
        card.controls.length ? indices.get(card.controls[0]!.id)! : -1,
        readings,
        isProfile(card.kind) ? card.kind : '',
      ]
      const panels = roomStyle.panels
      const start = panels.length ? panelIndex : -1
      for (const p of panels) {
        const icon = imageSource(p.picture, p.iconSize === 144 ? undefined : p.iconSize)
        const face = [
          p.left,
          p.textWidth,
          p.titleY,
          p.valueY,
          hex(colors.label),
          hex(colors.ink),
          true,
          p.iconX,
          p.iconY,
          icon,
        ]
        const tile = [
          0,
          left + p.bounds.left,
          top + p.bounds.top,
          p.bounds.width,
          p.bounds.height,
          p.title,
          hex(colors.ink),
          cardIndex,
          indices.get(p.reading.entity.id)!,
          0,
          -1,
          -1,
          false,
          false,
          false,
          hex(p.background),
          20,
          face,
        ]
        add('ambient_panels', tile)
        panelIndex++
      }
      const style = [
        left,
        top,
        width,
        height,
        hex(roomStyle.background),
        hex(roomStyle.accent),
        hex(roomStyle.ink),
        roomStyle.illustrated,
        panels.length
          ? null
          : imageSource(roomStyle.picture, card.kind === 'router' ? 44 : isProfile(card.kind) ? 36 : undefined),
        start,
        placement.page,
        isProfile(card.kind) ? imageSource('hero_' + card.kind, card.kind === 'router' ? 110 : undefined) : null,
        roomStyle.face ? Object.values(roomStyle.face) : [],
      ]
      add('room_styles', style)
      cardIndex++
      add('cards', args)
    }
  }
  if (doc) {
    const order = pageOrder(doc)
    const pageIndex = (id?: string) => order.indexOf(id ?? '')
    add('tracks', [-1, order.length, pageFrame().stride])

    for (const p of doc.pages)
      for (const c of p.components) {
        const { bounds, label, background, radius, face } = appearance(
          c,
          pageFrame(pageIndex(p.id), order.length),
        )
        const { left, top, width, height } = bounds
        const b = source(c),
          entity = entities.get(b?.entityId ?? '')
        const props = c.properties
        const args = [
          pageIndex(p.id),
          left,
          top,
          width,
          height,
          label,
          hex(props.accentColor),
          entity?.card ?? -1,
          (isProfile(c.type) || c.type === 'device' || c.type === 'strip') && !b?.attribute
            ? -1
            : (entity?.item ?? -1),
          b?.attribute === 'current_temperature'
            ? 2
            : b?.attribute === 'current_humidity'
              ? 5
              : b?.attribute === 'brightness'
                ? 1
                : 0,
          c.type === 'navigation' ? pageIndex(props.target) : -1,
          c.type === 'room' ? groups.findIndex((g) => g.id === props.target) : -1,
          c.type === 'clock',
          c.type === 'todo',
          props.showBrightness,
          hex(background),
          radius,
          face
            ? [
                face.left,
                face.textWidth,
                face.titleY,
                face.valueY,
                hex(face.titleColor),
                hex(face.valueColor),
                face.digits,
                face.iconX,
                face.iconY,
                imageSource(face.picture),
              ]
            : [],
        ]
        add('components', args)
      }
  }
  return {
    records,
    subscriptions,
    actions,
    pictures,
    home: doc ? 0 : -1,
  }
}
