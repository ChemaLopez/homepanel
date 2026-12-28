import { climateDetail, lightDetail, lightPresets } from '@homepanel/schema/detail-layout'
import type { PanelConfig } from '@homepanel/schema/domain/panel.ts'
import type { Settings } from './settings.ts'
import { stringify } from 'yaml'
import {
  panelModel,
  type Field,
  validate,
  migrateDocument,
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
export function generate(input: PanelConfig | PanelDocument, settings: Settings): string {
  const doc = migrateDocument(input)
  const config = doc.selection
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
  const { records, subscriptions, actions, pictures, home } = panelModel(config, doc)
  const renderedCards = records.filter(({ table }) => table === 'cards')
  const components = doc.pages.flatMap((page) => page.components)
  const renderedComponents = records.filter(({ table }) => table === 'components')
  for (const [index, component] of components.entries()) {
    const { fields } = renderedComponents[index]!
    const card = renderedCards[Number(fields[7])]
    const router = component.type === 'router' ||
      (fields[8] === -1 && card?.fields[10] === 'router')
    if (router && (component.layout.columns < 2 || component.layout.rows < 2))
      throw new RangeError('La tarjeta del router necesita al menos 2 × 2')
  }
  function cpp(value: Field): string {
    if (value === null) return 'nullptr'
    if (Array.isArray(value)) return '{' + value.map(cpp).join(',') + '}'
    if (typeof value === 'object')
      return '[](){ return id(hp_art_' + value.image + ')->get_lv_image_dsc(); }'
    return typeof value === 'string' ? literal(value) : String(value)
  }
  const init = [
    'hp::items.reserve(' + config.devices.length + ');',
    'hp::cards.reserve(' + records.filter((r) => r.table === 'cards').length + ');',
    'hp::minimal_enabled = true;',
    ...Object.entries(lightDetail).map(([name, rect]) => 'hp::light_layout.' + name + ' = ' + cpp([...rect]) + ';'),
    ...Object.entries(climateDetail).map(([name, rect]) => 'hp::climate_layout.' + name + ' = ' + cpp([...rect]) + ';'),
    'hp::light_palette = ' + cpp([...lightPresets]) + ';',
    ...records.map(({ table, fields }) =>
      table === 'add_climate'
        ? 'hp::add_climate(' + cpp(fields) + ');'
        : 'hp::' + table + '.push_back(' + cpp(table === 'areas' ? fields[0]! : fields) + ');',
    ),
  ]
  init.push(
    'hp::studio_page = hp::home_page = ' + home + ';',
    'hp::open_tasks_view = [](){ id(open_tasks).execute(); };',
  )
  const sensors = subscriptions.map(({ item, slot, entity, attribute }, i) => ({
    id: 'hp_state_' + i,
    platform: 'homeassistant',
    internal: true,
    entity_id: entity,
    attribute,
    on_value: [
      {
        lambda:
          'auto &value = hp::items.at(' +
          item +
          ').values[' +
          slot +
          ']; if (value != x) { value = x; hp::dirty = true; }',
      },
    ],
  }))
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
  const tuning = stringify({
    esp32: {
      framework: { advanced: { loop_task_stack_size: 16384, compiler_optimization: 'PERF' } },
    },
  })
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
  includes: [ui/design-system/minimal.h]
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
  - interval: 20ms
    then:
      - lambda: |-
          if (!hp::render_due()) return;
          static bool initialized = false;
          if (!initialized) {
            lv_obj_add_event_cb(id(nav_0), [](lv_event_t *){ hp::go_home(); }, LV_EVENT_CLICKED, nullptr);
            initialized = true;
          }
          auto now = id(house_time).now();
          std::string clock = now.is_valid() ? now.strftime("%H:%M") : "--:--";
          if (hp::studio_clock != clock) { hp::studio_clock = clock; hp::dirty = true; }
          hp::render(id(home_root), id(rooms_root), id(light_slider), id(current_tab),
                     id(ha_online), id(todo_count).state);
`
}
