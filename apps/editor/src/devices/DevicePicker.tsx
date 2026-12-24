import { useState } from 'react'
import { available, selectDevices, type Device } from '@homepanel/schema/domain/device.ts'
import { liftRoom, moveDevice, rooms } from '@homepanel/schema/domain/room.ts'
import { RoomSection } from '../rooms/RoomSection'
import { DeviceRow } from './DeviceRow'
import {
  cards,
  cardLabels,
  physicalDevices,
  makeCard,
  versionTwo,
  type PhysicalDevice,
  type DeviceCard,
  type CardPreferences,
} from '@homepanel/schema/domain/card.ts'
import type { PanelConfig } from '@homepanel/schema/domain/panel.ts'

interface Props {
  config: PanelConfig
  catalog?: Device[]
  onChange: (config: PanelConfig) => void
}
export function DevicePicker({ config, catalog, onChange }: Props) {
  const selected = config.devices
  const [query, search] = useState('')
  const [type, setType] = useState('')
  const [area, setArea] = useState('')
  const [online, setOnline] = useState(false)
  const [savedDevices, remember] = useState(selected)
  const inventory = catalog ?? savedDevices
  const [saved, cache] = useState(new Map<string, CardPreferences>())
  const ids = new Set(selected.map((d) => d.id))
  const all = physicalDevices([...selected, ...inventory.filter((d) => !ids.has(d.id))])
  const active = cards(config)
  const byId = new Map(active.map((c) => [c.id, c]))
  const movable = new Set(
    rooms(active)
      .slice(1)
      .map((room) => room.id),
  )
  const areas = rooms(all)
  const currentArea = areas.some((room) => room.id === area) ? area : ''
  const visible = all.filter((device) => {
    const card = byId.get(device.id) ?? makeCard(device)
    return (
      (!type || card.kind === type || makeCard(device).kind === type) &&
      (!currentArea || device.areaId === currentArea) &&
      (!online || device.entities.some((d) => available(d.state))) &&
      [device.name, card.name, ...device.entities.flatMap((d) => [d.name, d.alias, d.id])]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase())
    )
  })
  function update(devices: Device[], patch?: CardPreferences) {
    const preferences = new Map(saved)
    for (const card of active) preferences.set(card.id, card.preferences)
    if (patch) preferences.set(patch.id, patch)
    cache(preferences)
    onChange(versionTwo({ ...config, devices, cards: [...preferences.values()] }))
  }
  function toggle(group: Device[], checked: boolean) {
    if (!catalog && !checked) remember(selectDevices(inventory, group, false).concat(group))
    update(selectDevices(selected, group, checked))
  }
  function selectGroup(group: PhysicalDevice[], checked: boolean) {
    toggle(
      group.flatMap((d) => d.entities.filter((e) => !checked || !e.diagnostic)),
      checked,
    )
  }
  function reorder(list: DeviceCard[]) {
    update(list.flatMap((c) => c.device.entities))
  }

  return (
    <section>
      <div className="row">
        <h2>Dispositivos</h2>
        <small>
          {visible.length} de {all.length} grupos · {active.length} tarjetas · {selected.length}{' '}
          entidades seleccionadas
        </small>
      </div>
      <input
        className="search"
        placeholder="Buscar por nombre o identificador"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <div className="filters">
        <select aria-label="Tipo" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Todos los tipos</option>
          {Object.entries(cardLabels).map(([id, t]) => (
            <option key={id} value={id}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Habitación"
          value={currentArea}
          onChange={(e) => setArea(e.target.value)}
        >
          <option value="">Todas las estancias</option>
          {areas.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name}
            </option>
          ))}
        </select>
        <label>
          <input type="checkbox" checked={online} onChange={(e) => setOnline(e.target.checked)} />{' '}
          Disponibles
        </label>
      </div>
      {!catalog && (
        <p>
          Selección guardada. Conecta con Home Assistant para actualizar estancias, estados y
          controles.
        </p>
      )}
      {!visible.length && <p>Sin dispositivos para mostrar.</p>}
      {rooms(visible).map((room) => (
        <RoomSection
          key={room.id}
          room={room}
          selected={new Set(byId.keys())}
          onSelect={(checked) => selectGroup(room.devices, checked)}
          onLift={movable.has(room.id) ? () => reorder(liftRoom(active, room.id)) : undefined}
        >
          {room.devices.map((device) => (
            <DeviceRow
              key={device.id}
              device={device}
              card={byId.get(device.id)}
              discovered={!!catalog}
              onSelect={(checked) => selectGroup([device], checked)}
              onEntity={toggle}
              onMove={(from) => reorder(moveDevice(active, from, device.id))}
              onEdit={(patch) => update(selected, patch)}
            />
          ))}
        </RoomSection>
      ))}
    </section>
  )
}
