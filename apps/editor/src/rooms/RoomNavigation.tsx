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
