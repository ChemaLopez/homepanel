import { useState } from 'react'
import { available, selectDevices, type Device } from '../../domain/device.ts'
import { liftRoom, moveDevice, rooms } from '../../domain/room.ts'
import { RoomSection } from '../rooms/RoomSection'
import { DeviceRow } from './DeviceRow'
import { types } from './labels'

interface Props {
  selected: Device[]
  catalog?: Device[]
  onChange: (devices: Device[]) => void
}
export function DevicePicker({ selected, catalog, onChange }: Props) {
  const [query, search] = useState('')
  const [type, setType] = useState('')
  const [area, setArea] = useState('')
  const [online, setOnline] = useState(false)
  // Keep the last edited values when a device is unchecked and selected again.
  const [inventory, remember] = useState(catalog ?? selected)
  const ids = new Set(selected.map((d) => d.id))
  const all = [...selected, ...inventory.filter((d) => !ids.has(d.id))]
  const movable = new Set(
    rooms(selected)
      .slice(1)
      .map((room) => room.id),
  )
  const visible = all.filter(
    (d) =>
      (!type || d.domain === type) &&
      (!area || d.areaId === area) &&
      (!online || available(d.state)) &&
      [d.name, d.alias, d.id].join(' ').toLowerCase().includes(query.toLowerCase()),
  )
  function toggle(group: Device[], checked: boolean) {
    if (!checked) remember(selectDevices(inventory, group, false).concat(group))
    onChange(selectDevices(selected, group, checked))
  }

  return (
    <section>
      <div className="row">
        <h2>Dispositivos</h2>
        <small>{selected.length} seleccionados</small>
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
          {Object.entries(types).map(([id, t]) => (
            <option key={id} value={id}>
              {t}
            </option>
          ))}
        </select>
        <select aria-label="Habitación" value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="">Todas las estancias</option>
          {rooms(all).map((room) => (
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
          Selección guardada. Conecta con Home Assistant para actualizar estancias, estados y controles.
        </p>
      )}
      {!visible.length && <p>Sin dispositivos para mostrar.</p>}
      {rooms(visible).map((room) => (
        <RoomSection
          key={room.id}
          room={room}
          selected={ids}
          onSelect={(checked) => toggle(room.devices, checked)}
          onLift={movable.has(room.id) ? () => onChange(liftRoom(selected, room.id)) : undefined}
        >
          {room.devices.map((device) => (
            <DeviceRow
              key={device.id}
              device={device}
              checked={ids.has(device.id)}
              discovered={!!catalog}
              onSelect={(checked) => toggle([device], checked)}
              onMove={(from) => onChange(moveDevice(selected, from, device.id))}
              onEdit={(patch) =>
                onChange(selected.map((d) => (d.id === device.id ? { ...d, ...patch } : d)))
              }
            />
          ))}
        </RoomSection>
      ))}
    </section>
  )
}
