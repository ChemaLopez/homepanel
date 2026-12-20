import { generate } from '../backend/firmware/generate.ts'
import { discover } from '../backend/home-assistant/catalog.ts'
import { readFileSync, writeFileSync } from 'node:fs'
import { parse } from 'yaml'
const root = process.argv[2]
const settings = parse(readFileSync(root + '/settings.example.yaml', 'utf8'))
const states = Array.from({ length: Number(process.argv[3] || 10) }, (_, i) => ({
  entity_id: ['light', 'sensor', 'binary_sensor', 'switch', 'climate'][i % 5] + '.item_' + i,
  state: i % 5 === 4 ? 'cool' : 'on',
  attributes: {
    friendly_name: 'Lámpara ' + i,
    supported_color_modes: ['rgb', 'color_temp'],
    effect_list: ['Rainbow', 'Solid'],
    hvac_modes: ['off', 'heat', 'cool'],
    fan_modes: ['auto', 'high'],
    min_temp: 18,
    max_temp: 29,
    temperature: 22,
    target_temp_step: 0.5,
  },
}))
writeFileSync(
  root + '/panel.yaml',
  generate({ version: 1, todo: 'todo.home', devices: discover(states, [], [], []) }, settings),
  { flag: 'wx' },
)
