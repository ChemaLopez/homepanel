import { displayed, type Device, type Preferences } from '../../domain/device.ts'
import { labels } from './labels'

interface Props {
  device: Device
  checked: boolean
  discovered: boolean
  onSelect: (checked: boolean) => void
  onEdit: (patch: Preferences) => void
  onMove: (from: string) => void
}
export function DeviceRow({ device, checked, discovered, onSelect, onEdit, onMove }: Props) {
  const { id, alias, name, favorite, missing, controls } = device
  const status = missing ? 'Ausente' : discovered ? displayed(device) : ''
  return (
    <div
      className="device"
      draggable={checked}
      onDragStart={(e) => e.dataTransfer.setData('application/x-homepanel-device', id)}
      onDragOver={(e) => checked && e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        if (checked) onMove(e.dataTransfer.getData('application/x-homepanel-device'))
      }}
    >
      <input
        type="checkbox"
        aria-label={id}
        checked={checked}
        onChange={(e) => onSelect(e.target.checked)}
      />
      <div>
        {checked ? (
          <input
            className="alias"
            aria-label={'Nombre ' + id}
            value={alias ?? name}
            placeholder={name}
            onChange={(e) => onEdit({ alias: e.target.value })}
          />
        ) : (
          name
        )}
        <small>{id}</small>
        <small>{[status, ...controls.map((c) => labels[c])].filter(Boolean).join(' · ')}</small>
      </div>
      {checked && (
        <button
          className="star"
          aria-label={'Favorito ' + id}
          aria-pressed={!!favorite}
          onClick={() => onEdit({ favorite: !favorite })}
        >
          {favorite ? '★' : '☆'}
        </button>
      )}
    </div>
  )
}
