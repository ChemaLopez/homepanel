import type { PhysicalDevice } from '@homepanel/schema/domain/card.ts'
import type { ReactNode } from 'react'
import type { Room } from '@homepanel/schema/domain/room.ts'
interface Props {
  room: Room<PhysicalDevice>
  selected: Set<string>
  onSelect: (checked: boolean) => void
  onLift?: () => void
  children: ReactNode
}

export function RoomSection({ room, selected, onSelect, onLift, children }: Props) {
  const count = room.devices.filter((d) => selected.has(d.id)).length
  return (
    <article>
      <div className="room">
        <label>
          <input
            type="checkbox"
            ref={(el) => {
              if (el) el.indeterminate = count > 0 && count < room.devices.length
            }}
            checked={count === room.devices.length}
            onChange={(e) => onSelect(e.target.checked)}
          />{' '}
          {room.name}
        </label>
        {onLift && (
          <button onClick={onLift} aria-label={'Subir ' + room.name}>
            ↑
          </button>
        )}
      </div>
      {children}
    </article>
  )
}
