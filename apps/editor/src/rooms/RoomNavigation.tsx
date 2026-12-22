import type { DeviceCard } from '@homepanel/schema/domain/card.ts'
import type { Room } from '@homepanel/schema/domain/room.ts'
interface Props {
  rooms: Room<DeviceCard>[]
  current: number
  onSelect: (index: number) => void
}

export function RoomNavigation({ rooms, current, onSelect }: Props) {
  return (
    <div className="side">
      <button disabled={!current} onClick={() => onSelect(current - 1)}>
        Anterior
      </button>
      <b>{rooms[current]?.name || 'Habitaciones'}</b>
      <button disabled={current + 1 >= rooms.length} onClick={() => onSelect(current + 1)}>
        Siguiente
      </button>
      <span>
        {rooms.length ? current + 1 : 0} / {rooms.length}
      </span>
    </div>
  )
}

interface TabProps extends Props {
  page: number
  pages: number
  onPage: (index: number) => void
}

export function RoomTabs({ rooms, current, onSelect, page, pages, onPage }: TabProps) {
  const start = Math.floor(current / 4) * 4
  return (
    <div className="room-tabs">
      {rooms.slice(start, start + 4).map((r, i) => (
        <button key={r.id} aria-pressed={current === start + i} onClick={() => onSelect(start + i)}>
          {r.name}
        </button>
      ))}
      {rooms.length > 4 && (
        <button onClick={() => onSelect(start + 4 >= rooms.length ? 0 : start + 4)}>
          Más &gt;
        </button>
      )}
      {pages > 1 && (
        <button aria-label="Cambiar página" onClick={() => onPage((page + 1) % pages)}>
          {page + 1} / {pages} &gt;
        </button>
      )}
    </div>
  )
}
