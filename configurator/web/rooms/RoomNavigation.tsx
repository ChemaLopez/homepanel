import type { Room } from '../../domain/room.ts'
interface Props {
  rooms: Room[]
  current: number
  home: boolean
  onSelect: (index: number) => void
}

export function RoomNavigation({ rooms, current, home, onSelect }: Props) {
  return (
    <div className="side">
      {home ? (
        <>
          <span>
            Pendientes
            <br />—
          </span>
          {rooms.slice(0, 3).map((room, i) => (
            <button key={room.id} onClick={() => onSelect(i)}>
              {room.name}
            </button>
          ))}
        </>
      ) : (
        <>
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
        </>
      )}
    </div>
  )
}
