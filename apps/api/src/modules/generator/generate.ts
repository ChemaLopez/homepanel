import { cards, cardLabels, cardIcons } from '@homepanel/schema/domain/card.ts'
import { actuator, sensitive } from '@homepanel/schema/domain/actuator.ts'
import { adapter, type Operation } from '@homepanel/schema/domain/adapters.ts'
import { rooms } from '@homepanel/schema/domain/room.ts'
import { title } from '@homepanel/schema/domain/device.ts'
import type { PanelConfig } from '@homepanel/schema/domain/panel.ts'
import type { Settings } from './settings.ts'
import { stringify } from 'yaml'
import {
  validate,
  panelDocument,
  appearance,
  roomAppearance,
  source,
  panelFonts,
  type PanelDocument,
} from '@homepanel/schema'

// Escapar también las sustituciones de ESPHome al insertar metadatos UTF-8.
const literal = (s?: string) =>
  '"' +
  Array.from(Buffer.from(String(s || '')), (b) => '\\' + b.toString(8).padStart(3, '0')).join('') +
  '"'

/**
 * Traduce el diseño validado a suscripciones, acciones y tablas LVGL.
 * @throws Si el diseño o las sustituciones de ESPHome son inválidos.
 */
export function generate(
  input: PanelConfig | PanelDocument,
  settings: Settings,
  minimalDemo = false,
): string {
  const doc = input.version === 3 ? panelDocument.parse(input) : undefined
  const config = input.version === 3 ? doc!.selection : input
  validate(config)
  const { device_name, friendly_name, timezone, screen_timeout } = settings
  if (
    !/^[a-z0-9][a-z0-9-]{0,62}$/.test(device_name || '') ||
    !/^[\w/+:-]+$/.test(timezone || '') ||
    !/^\d+(ms|s|min|h)$/.test(screen_timeout || '') ||
    !friendly_name ||
    /[\n\r$]/.test(friendly_name)
  )
    throw Error('Revisa los ajustes del panel en settings.yaml')
  const substitutions = {
    device_name,
    friendly_name,
    timezone,
    screen_timeout,
    todo_entity: config.todo,
    hp_body_size: String(panelFonts.body),
    hp_value_size: String(panelFonts.value),
    hp_digits_size: String(panelFonts.digits),
  }
  const layout = cards(config)
  const init = [
    'hp::items.reserve(' + config.devices.length + ');',
    'hp::cards.reserve(' + layout.length + ');',
  ]
  const sensors = []
  if (minimalDemo) init.push('hp::minimal_enabled = true;')
  const pictures = new Map<string, { name: string; resize?: string | undefined }>()
  function imageSource(name?: string, resize?: number) {
    if (!name) return 'nullptr'
    const key = resize ? name + '_' + resize : name
    pictures.set(key, { name, resize: resize ? resize + 'x' + resize : undefined })
    return '[](){ return id(hp_art_' + key + ')->get_lv_image_dsc(); }'
  }
  const hex = (color: string) => '0x' + color.slice(1)
  const actions = new Map<string, Operation>()
  const list = (strings: string[]) => '{' + strings.map(literal).join(',') + '}'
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
    init.push('hp::areas.push_back(' + literal(group.name) + ');')
    for (const [position, card] of group.devices.entries()) {
      const roomStyle = roomAppearance(
        card,
        position % 4,
        Math.min(4, group.devices.length - position + (position % 4)),
      )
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
          literal(d.id),
          literal(title(d)),
          literal(d.unit),
          literal(d.kind),
          mask,
          min,
          max,
          list(actuator(d) ? d.presets : d.domain === 'light' ? d.effects : []),
          sensitive(d),
          actuator(d) ? d.percentageStep : 1,
          climate && ambient ? indices.get(ambient.entity.id) : -1,
        ]
        init.push('hp::items.push_back({' + args.join(',') + '});')
        if (climate) {
          init.push(
            'hp::add_climate({' +
              [d.min, d.max, d.step, list(d.modes), list(d.fans)].join(',') +
              '});',
          )
        }
        for (const [slot, attribute] of [undefined, ...fields].entries()) {
          if (slot && !attribute) continue
          sensors.push({
            id: 'hp_state_' + sensors.length,
            platform: 'homeassistant',
            internal: true,
            entity_id: d.id,
            attribute,
            on_value: [
              {
                lambda:
                  'auto &value = hp::items.at(' +
                  index +
                  ').values[' +
                  slot +
                  ']; if (value != x) { value = x; hp::dirty = true; }',
              },
            ],
          })
        }
        index++
      }
      const readings = card.readings.map((r) => {
        const slot =
          r.attribute === 'current_temperature' ? 2 : r.attribute === 'current_humidity' ? 5 : 0
        const label = slot || r.name !== title(r.entity) ? literal(r.name) : 'nullptr'
        const alert = r.batteryAlert ? indices.get(r.batteryAlert.id) : -1
        return '{' + [indices.get(r.entity.id), slot, label, alert].join(',') + '}'
      })
      const args = [
        area,
        card.favorite,
        literal(card.name),
        literal(cardLabels[card.kind]),
        literal(cardIcons[card.kind]),
        card.kind === 'strip' && !card.preferences.primary,
        card.readings.indexOf(card.primary),
        card.controls.length === 1 ? indices.get(card.controls[0]!.id) : -1,
        card.controls.length ? indices.get(card.controls[0]!.id) : -1,
        '{' + readings.join(',') + '}',
      ]
      if (minimalDemo) {
        const panels = roomStyle.panels
        const start = panels.length ? panelIndex : -1
        for (const p of panels) {
          const icon = imageSource(p.picture, p.iconSize === 144 ? undefined : p.iconSize)
          const face = [
            p.left, p.textWidth, p.titleY, p.valueY, '0x21353B', '0x102B33', true,
            p.iconX, p.iconY, icon,
          ]
          const tile = [
            0, left + p.bounds.left, top + p.bounds.top, p.bounds.width, p.bounds.height,
            literal(p.title), '0x102B33', cardIndex, indices.get(p.reading.entity.id),
            0, -1, -1, false, false, false, hex(p.background), 20, '{' + face.join(',') + '}',
          ]
          init.push('hp::ambient_panels.push_back({' + tile.join(',') + '});')
          panelIndex++
        }
        const style =
          '{' +
          [
            left,
            top,
            width,
            height,
            hex(roomStyle.background),
            hex(roomStyle.accent),
            hex(roomStyle.ink),
            roomStyle.illustrated,
            panels.length ? 'nullptr' : imageSource(roomStyle.picture),
            start,
          ].join(',') +
          '}'
        init.push('hp::room_styles.push_back(' + style + ');')
      }
      cardIndex++
      init.push('hp::cards.push_back({' + args.join(',') + '});')
    }
  }
  if (doc) {
    const pageIndex = (id?: string) => doc.pages.findIndex((p) => p.id === id)
    init.push(
      'hp::studio_page = hp::home_page = ' + pageIndex(doc.homePage) + ';',
      'hp::open_tasks_view = [](){ id(open_tasks).execute(); };',
    )
    for (const [page, p] of doc.pages.entries())
      for (const c of p.components) {
        const { bounds, label, background, radius, face } = appearance(c)
        const { left, top, width, height } = bounds
        const b = source(c),
          entity = entities.get(b?.entityId ?? '')
        const props = c.properties
        const args = [
          page,
          left,
          top,
          width,
          height,
          literal(label),
          hex(props.accentColor),
          entity?.card ?? -1,
          (c.type === 'device' || c.type === 'strip') && !b?.attribute ? -1 : (entity?.item ?? -1),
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
            ? '{' +
              [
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
              ].join(',') +
              '}'
            : '{}',
        ]
        init.push('hp::components.push_back({' + args.join(',') + '});')
      }
  }
  const commands = [...actions.keys()]
  const scripts = commands.map((key) => {
    const { service: action, parameter } = actions.get(key)!
    const extra =
      key === 'rgb_color'
        ? '          data_template: {rgb_color: "{{ colour | from_json }}"}\n          variables: {colour: !lambda "return payload;"}\n'
        : ''
    return `  - id: hp_${key}
    mode: parallel
    parameters: {target_id: string, payload: string}
    then:
      - homeassistant.action:
          action: ${action}
          data:
            entity_id: !lambda return target_id;
${!parameter || extra ? '' : '            ' + parameter + ': !lambda return payload;\n'}${extra}          on_error:
            - lambda: hp::error_until = millis() + 4000;`
  })
  const images = pictures.size
    ? stringify({
        image: [...pictures].map(([key, { name, resize }]) => ({
          platform: 'file',
          id: 'hp_art_' + key,
          file: 'assets/icons/studio/' + name + '.svg',
          resize,
          type: 'RGB',
          transparency: 'alpha_channel',
        })),
      })
    : ''
  // Reservar margen para dibujar los controles anidados del panel lateral.
  const tuning = minimalDemo
    ? stringify({
        esp32: {
          framework: { advanced: { loop_task_stack_size: 16384, compiler_optimization: 'PERF' } },
        },
      })
    : ''
  return `# Generado por HomePanel. Editar en el configurador.
substitutions: ${stringify(substitutions, { collectionStyle: 'flow', lineWidth: 0, defaultStringType: 'QUOTE_DOUBLE' }).trim()}
packages:
  board: !include hardware/waveshare-7b/board.yaml
  common: !include common.yaml
  screen: !include ui/panel.yaml
  status: !include core/status.yaml
  network: !include core/wifi.yaml
  api: !include core/api.yaml
  updates: !include core/ota.yaml
  clock: !include core/time.yaml
  tasks: !include integrations/homeassistant/todo.yaml
  operations: !include features/todo/actions.yaml
${tuning}${images}esphome:
  includes: [ui/${minimalDemo ? 'minimal' : 'panel'}.h]
  on_boot:
    priority: 800
    then:
      - lambda: |-
          ${init.join('\n          ')}
          hp::open_rooms = [](){ id(go_page).execute(1); };
          hp::send = [](std::string key, std::string entity, std::string value) {
            if (!id(ha_online)) return;
            ${commands.map((k) => 'if (key == "' + k + '") id(hp_' + k + ').execute(entity, value);').join('\n            ')}
          };
text_sensor:
${sensors.length ? sensors.map((s) => '  - ' + JSON.stringify(s)).join('\n') : '  []'}
script:
${scripts.length ? scripts.join('\n') : '  []'}
interval:
  - interval: ${minimalDemo ? 20 : 250}ms
    then:
      - lambda: |-
          ${minimalDemo ? 'if (!hp::render_due()) return;' : ''}
          ${
            doc
              ? `static bool initialized = false;
          if (!initialized) {
            lv_obj_add_event_cb(id(nav_0), [](lv_event_t *){ hp::studio_page = hp::home_page; hp::dirty = true; }, LV_EVENT_CLICKED, nullptr);
            initialized = true;
          }
          auto now = id(house_time).now();
          std::string clock = now.is_valid() ? now.strftime("%H:%M") : "--:--";
          if (hp::studio_clock != clock) { hp::studio_clock = clock; hp::dirty = true; }`
              : ''
          }
          hp::render(id(home_root), id(rooms_root), id(light_slider), id(current_tab),
                     id(ha_online), id(todo_count).state);
`
}
