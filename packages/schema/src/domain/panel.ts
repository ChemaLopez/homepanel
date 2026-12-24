import { cardId, physicalDevices, versionTwo, type CardPreferences } from './card.ts'
import { actuator } from './actuator.ts'
import { available, type Entity, type Device } from './device.ts'

export interface TaskList extends Entity {
  domain: 'todo'
}
export type Catalog = Array<Device | TaskList>

export type Exclusion = Pick<Entity, 'id' | 'key'>

export interface PanelConfig {
  version: 1 | 2
  cards?: CardPreferences[]
  todo: string
  todoKey?: string | undefined
  devices: Device[]
}

function lookup<T extends Entity>(items: T[], id: string, key?: string) {
  return (
    items.find((item) => key && item.key === key) ??
    items.find((item) => item.id === id && (!key || !item.key))
  )
}

// El registro de HA permite conservar preferencias tras un cambio de entity_id.
export function reconcile(
  config: PanelConfig,
  catalog: Catalog,
  excluded: Exclusion[] = [],
): PanelConfig {
  const task = lookup(
    catalog.filter((d) => d.domain === 'todo'),
    config.todo,
    config.todoKey,
  )
  const devices = catalog.filter((d) => d.domain !== 'todo')
  const previousSelection = config.devices.filter(
    (d) => !excluded.some((e) => e.id === d.id || (e.key && e.key === d.key)),
  )
  const selected = previousSelection.map((old): Device => {
    const current = lookup(devices, old.id, old.key)
    if (!current) return { ...old, state: 'unavailable', missing: true }
    if (
      current.domain === old.domain &&
      !available(current.state) &&
      (current.domain === 'climate' ||
        (current.domain === 'vacuum' && !current.features) ||
        (actuator(current) && !current.features))
    )
      return {
        ...old,
        state: current.state,
        deviceId: current.deviceId,
        deviceName: current.deviceName,
        key: current.key,
        area: current.area,
        areaId: current.areaId,
        id: current.id,
        name: current.name,
        missing: false,
      }
    const preferences = { alias: old.alias, favorite: old.favorite }
    if (
      current.domain === 'light' &&
      old.domain === 'light' &&
      !available(current.state) &&
      !current.controls.length
    ) {
      return {
        ...current,
        ...preferences,
        controls: old.controls,
        effects: old.effects,
        min: old.min,
        max: old.max,
      }
    }
    return { ...current, ...preferences }
  })
  // Las preferencias viajan con la entidad incluso al cambiar de ID o estancia.
  const previous = new Map(selected.map((d, i) => [d, previousSelection[i]!]))
  const renamed = new Map(previousSelection.map((d, i) => [d.id, selected[i]!.id]))
  function rename(key: string) {
    const [id, attr] = key.split(':')
    return (renamed.get(id!) ?? id) + (attr ? ':' + attr : '')
  }
  const cards = physicalDevices(selected).map((group) => {
    const old = group.entities.map((d) => previous.get(d)!)
    const prefs = old.map((d) => config.cards?.find((p) => p.id === cardId(d)))
    const unique = [...new Set(prefs)].filter((p) => !!p)
    const primary = unique.find((p) => p.primary)?.primary
    return {
      id: group.id,
      roomSize: unique.find((p) => p.roomSize)?.roomSize,
      alias:
        unique.length > 1
          ? unique.find((p) => p.alias)?.alias
          : (unique[0]?.alias ?? (old.length === 1 ? old[0]?.alias : undefined)),
      favorite: old.some((d, i) => prefs[i]?.favorite ?? d.favorite),
      primary: primary && rename(primary),
      readings: unique.flatMap((p) => p.readings.map(rename)),
    }
  })
  return versionTwo({
    ...config,
    todo: task?.id ?? config.todo,
    todoKey: task?.key ?? config.todoKey,
    devices: selected,
    cards,
  })
}
