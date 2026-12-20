import type { Device } from './device.ts'

export interface Room {
  id: string
  name: string
  devices: Device[]
}

export function rooms(devices: Device[]): Room[] {
  const result = new Map<string, Room>()
  for (const device of devices) {
    const { areaId: id, area: name } = device
    const room = result.get(id) ?? { id, name, devices: [] }
    room.devices.push(device)
    result.set(id, room)
  }
  return [...result.values()]
}

export function liftRoom(devices: Device[], roomId: string) {
  const groups = rooms(devices)
  const index = groups.findIndex((room) => room.id === roomId)
  if (index < 1) return devices
  groups.splice(index - 1, 0, ...groups.splice(index, 1))
  return groups.flatMap((room) => room.devices)
}

export function moveDevice(devices: Device[], from: string, to: string) {
  const groups = rooms(devices)
  const group = groups.find((room) => room.devices.some((d) => d.id === from))
  if (!group || from === to) return devices
  const target = group.devices.findIndex((d) => d.id === to)
  if (target < 0) return devices
  const source = group.devices.findIndex((d) => d.id === from)
  group.devices.splice(target, 0, ...group.devices.splice(source, 1))
  return groups.flatMap((room) => room.devices)
}
