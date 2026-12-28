import type { discover } from '@homepanel/schema'
import { normalized } from '@homepanel/schema/domain/appliance.ts'
import type { RouterDisabledCounts, RouterLive, RouterRate } from '@homepanel/schema/domain/api.ts'
import { isIP } from 'node:net'

type State = Parameters<typeof discover>[0][number]
type Device = Parameters<typeof discover>[2][number]
type Entry = Parameters<typeof discover>[3][number]
type Role = 'wan' | 'down' | 'up' | 'externalIp'

const roles: ReadonlyMap<string, Role> = new Map([
  ['binary_sensor.wan_status', 'wan'],
  ['sensor.download_speed', 'down'],
  ['sensor.upload_speed', 'up'],
  ['sensor.external_ip', 'externalIp'],
])

const disabledGroups: ReadonlyMap<string, keyof RouterDisabledCounts> = new Map([
  ['data_received', 'totals'], ['data_sent', 'totals'],
  ['packets_received', 'totals'], ['packets_sent', 'totals'],
  ['packet_download_speed', 'packetRates'], ['packet_upload_speed', 'packetRates'],
  ['download_speed_no_rollover_handling', 'uncorrectedRates'],
  ['upload_speed_no_rollover_handling', 'uncorrectedRates'],
  ['packet_download_speed_no_rollover_handling', 'uncorrectedRates'],
  ['packet_upload_speed_no_rollover_handling', 'uncorrectedRates'],
  ['wan_status', 'network'], ['port_mapping_number_of_entries_ipv4', 'network'],
])

function role(entry: Entry) {
  return roles.get(entry.entity_id.split('.')[0] + '.' + entry.translation_key)
}

function rate(state: State | undefined): RouterRate | null {
  const raw = state?.state.trim()
  const unit = state?.attributes?.unit_of_measurement
  if (!raw || !/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(raw) || !unit ||
    !/^(?:[kKMGT]i?)?(?:B|bit)\/s$/.test(unit)) return null
  const value = Number(raw)
  return Number.isFinite(value) ? { value, unit } : null
}

/** Conserva en memoria solo las lecturas necesarias del X50 y devuelve datos sin identificadores. */
export function routerReadings(devices: Device[], entries: Entry[], states: State[]) {
  const candidates = new Set(devices.filter((device) =>
    !device.disabled_by &&
    /^(tp link|tplink)\b/.test(normalized(device.manufacturer ?? '')) &&
    /\bx50\b/.test(normalized(device.model || device.name || '')),
  ).map((device) => device.id))
  const registered = entries.filter((entry) => entry.device_id && candidates.has(entry.device_id) && entry.platform === 'upnp')
  const matches = new Set(registered.filter((entry) => role(entry)).map((entry) => entry.device_id))
  if (matches.size !== 1) {
    const status = matches.size === 0 ? 'not-found' : 'ambiguous'
    return { read: (): RouterLive => ({ status }), update: undefined }
  }

  const disabled: RouterDisabledCounts = { totals: 0, packetRates: 0, uncorrectedRates: 0, network: 0, other: 0 }
  const byRole = new Map<Role, string[]>()
  for (const entry of registered) {
    if (!matches.has(entry.device_id)) continue
    if (entry.disabled_by) {
      disabled[disabledGroups.get(entry.translation_key ?? '') ?? 'other']++
      continue
    }
    const key = role(entry)
    if (key && !entry.hidden_by) byRole.set(key, [...(byRole.get(key) ?? []), entry.entity_id])
  }

  // Cada rol tiene una fuente inequívoca. Las variantes UPnP no sustituyen a los sensores principales.
  const selected = new Map([...byRole].flatMap(([key, ids]) => ids.length === 1 ? [[ids[0]!, key] as const] : []))
  const values: Pick<Extract<RouterLive, { status: 'ready' }>, 'wan' | 'down' | 'up' | 'externalIpDetected'> = {
    wan: 'unavailable', down: null, up: null, externalIpDetected: false,
  }
  function update(entityId: string, state: State | undefined) {
    const key = selected.get(entityId)
    if (key === 'wan') {
      values.wan = state?.state === 'on' || state?.state === 'off' ? state.state : 'unavailable'
    } else if (key === 'down' || key === 'up') {
      values[key] = rate(state)
    } else if (key === 'externalIp') {
      const address = state?.state.trim() ?? ''
      values.externalIpDetected = isIP(address) !== 0 && /[1-9a-f]/i.test(address)
    }
  }

  for (const state of states) update(state.entity_id, state)
  return {
    read(): RouterLive {
      const { wan, down, up, externalIpDetected } = values
      return {
        status: 'ready', wan, disabled,
        down: wan === 'on' ? down : null,
        up: wan === 'on' ? up : null,
        externalIpDetected: wan === 'on' && externalIpDetected,
      }
    },
    update,
  }
}
