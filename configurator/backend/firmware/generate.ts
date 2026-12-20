import { climateControls, type ClimateControl } from '../../domain/climate.ts'
import { rooms } from '../../domain/room.ts'
import type { LightControl } from '../../domain/device.ts'
import type { PanelConfig } from '../../domain/panel.ts'
import type { Settings } from '../configuration/settings.ts'
import { attributes, validate } from '../configuration/validate.ts'

// Escape all UTF-8 bytes, including ESPHome substitutions, before embedding metadata.
const literal = (s?: string) =>
  '"' +
  Array.from(Buffer.from(String(s || '')), (b) => '\\' + b.toString(8).padStart(3, '0')).join('') +
  '"'

export function generate(config: PanelConfig, settings: Settings) {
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
  }
  const init = ['hp::items.reserve(' + config.devices.length + ');'],
    sensors = [],
    actions = new Set<LightControl | ClimateControl>()
  let index = 0
  for (const [area, group] of rooms(config.devices).entries()) {
    init.push('hp::areas.push_back(' + literal(group.name) + ');')
    for (const d of group.devices) {
      const climate = d.domain === 'climate'
      const controls: readonly string[] = d.controls
      const keys = climate ? climateControls : attributes
      const mask = keys.reduce(
        (n: number, a: string, i: number) => n | (controls.includes(a) ? 1 << i : 0),
        0,
      )
      const low = d.domain === 'light' ? d.min : undefined
      const high = d.domain === 'light' ? d.max : undefined
      const min = low && Number.isSafeInteger(low) && low > 0 ? low : 2000
      const max = high && Number.isSafeInteger(high) && high > min ? high : Math.max(6500, min + 1)
      const list = (strings: string[]) => '{' + strings.map(literal).join(',') + '}'
      const args = [
        area,
        !!d.favorite,
        literal(d.id),
        literal(d.alias || d.name),
        literal(d.unit),
        literal(d.kind),
        mask,
        min,
        max,
        climate ? '{}' : list(d.effects),
      ]
      init.push('hp::items.push_back({' + args.join(',') + '});')
      if (climate) {
        init.push(
          'hp::add_climate({' + [d.min, d.max, d.step, list(d.modes), list(d.fans)].join(',') + '});',
        )
      }
      for (const action of d.controls) actions.add(action)
      // Slots in Item::values are shared by the two detail views.
      const fields = climate
        ? ['temperature', 'current_temperature', 'fan_mode', 'hvac_action']
        : attributes
      for (const [slot, attribute] of [undefined, ...fields].entries()) {
        if (
          attribute &&
          !controls.includes(attribute) &&
          attribute !== 'current_temperature' &&
          attribute !== 'hvac_action'
        )
          continue
        sensors.push({
          id: 'hp_state_' + sensors.length,
          platform: 'homeassistant',
          internal: true,
          entity_id: d.id,
          attribute,
          on_value: [
            {
              lambda: 'hp::items.at(' + index + ').values[' + slot + '] = x;',
            },
          ],
        })
      }
      index++
    }
  }
  const commands = ['toggle', ...actions]
  const scripts = commands.map((key) => {
    const toggle = key === 'toggle'
    const action = toggle
      ? 'homeassistant.toggle'
      : climateControls.some((c) => key === c)
        ? 'climate.set_' + key
        : 'light.turn_on'
    const extra = toggle
      ? ''
      : key === 'rgb_color'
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
${toggle || extra ? '' : '            ' + key + ': !lambda return payload;\n'}${extra}          on_error:
            - lambda: hp::error_until = millis() + 4000;`
  })
  return `# Generado por HomePanel. Editar en el configurador.
substitutions: ${JSON.stringify(substitutions)}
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
esphome:
  includes: [ui/panel.h]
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
${scripts.join('\n')}
interval:
  - interval: 250ms
    then:
      - lambda: |-
          hp::render(id(home_root), id(rooms_root), id(light_slider), id(current_tab),
                     id(ha_online), id(todo_count).state);
`
}
