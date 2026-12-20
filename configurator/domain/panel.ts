import { available, type Entity, type Device } from './device.ts'

export interface TaskList extends Entity {
  domain: 'todo'
}
export type Catalog = Array<Device | TaskList>

export interface PanelConfig {
  version: 1
  todo: string
  todoKey?: string
  devices: Device[]
}

export interface PanelHistory {
  config: PanelConfig
  previous: PanelConfig | false
  active: PanelConfig | false
}

function lookup<T extends Entity>(items: T[], id: string, key?: string) {
  return (
    items.find((item) => key && item.key === key) ??
    items.find((item) => item.id === id && (!key || !item.key))
  )
}

// El registro de HA permite conservar preferencias tras un cambio de entity_id.
export function reconcile(config: PanelConfig, catalog: Catalog): PanelConfig {
  const task = lookup(
    catalog.filter((d) => d.domain === 'todo'),
    config.todo,
    config.todoKey,
  )
  const devices = catalog.filter((d) => d.domain !== 'todo')
  return {
    ...config,
    todo: task?.id ?? config.todo,
    todoKey: task?.key ?? config.todoKey,
    devices: config.devices.map((old): Device => {
      const current = lookup(devices, old.id, old.key)
      if (!current) return { ...old, state: 'unavailable', missing: true }
      if (current.domain === 'climate' && old.domain === 'climate' && !available(current.state))
        return {
          ...old,
          state: current.state,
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
    }),
  }
}
