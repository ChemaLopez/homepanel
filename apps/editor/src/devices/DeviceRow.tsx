import { useState } from 'react'
import {
  cardLabels,
  makeCard,
  readingsFor,
  readingValue,
  type DeviceCard,
  type CardPreferences,
  type PhysicalDevice,
} from '@homepanel/schema/domain/card.ts'
import type { Device } from '@homepanel/schema/domain/device.ts'
import { labels } from './labels'

interface Props {
  device: PhysicalDevice
  card?: DeviceCard
  discovered: boolean
  onSelect: (checked: boolean) => void
  onEntity: (entities: Device[], checked: boolean) => void
  onEdit: (patch: CardPreferences) => void
  onMove: (from: string) => void
}
export function DeviceRow({ device, card, discovered, onSelect, onEdit, onEntity, onMove }: Props) {
  const [expanded, expand] = useState(false)
  const { id, name, entities } = device
  const prefs = card?.preferences
  const rows = card?.sources ?? []
  const choices = readingsFor(device, card?.name)
  // Una lectura de atributo puede reaparecer al desmarcar el sensor equivalente.
  if (card)
    for (const r of readingsFor(card.device, card.name)) {
      if (!choices.some((c) => c.id === r.id)) choices.push(r)
    }
  const visible = [...rows, ...choices.filter((r) => !prefs?.readings.includes(r.id))]
  function move(index: number, delta: number) {
    if (!prefs) return
    const readings = [...prefs.readings]
    readings.splice(index + delta, 0, ...readings.splice(index, 1))
    onEdit({ ...prefs, readings })
  }
  return (
    <div className="device-group">
      <div
        className="device"
        draggable={!!card}
        onDragStart={(e) => e.dataTransfer.setData('application/x-homepanel-device', id)}
        onDragOver={(e) => card && e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (card) onMove(e.dataTransfer.getData('application/x-homepanel-device'))
        }}
      >
        <input
          type="checkbox"
          aria-label={'Seleccionar ' + name}
          checked={!!card}
          disabled={!card && entities.every((d) => d.diagnostic)}
          onChange={(e) => onSelect(e.target.checked)}
        />
        <div>
          {prefs ? (
            <input
              className="alias"
              aria-label={'Nombre ' + name}
              value={prefs.alias ?? name}
              placeholder={name}
              onChange={(e) => onEdit({ ...prefs, alias: e.target.value })}
            />
          ) : (
            name
          )}
          <small>
            {cardLabels[(card ?? makeCard(device)).kind]} · {card?.device.entities.length ?? 0} de{' '}
            {entities.length} seleccionadas
          </small>
        </div>
        {prefs && (
          <button
            className="star"
            aria-label={'Favorito ' + name}
            aria-pressed={!!prefs.favorite}
            onClick={() => onEdit({ ...prefs, favorite: !prefs.favorite })}
          >
            {prefs.favorite ? '★' : '☆'}
          </button>
        )}
        <button
          aria-expanded={expanded}
          aria-label={'Lecturas de ' + name}
          onClick={() => expand(!expanded)}
        >
          {expanded ? '▴' : '▾'}
        </button>
      </div>
      {expanded && (
        <div className="readings">
          {prefs && (
            <label>
              Principal{' '}
              <select
                value={prefs.primary ? card?.primary.id : ''}
                onChange={(e) => onEdit({ ...prefs, primary: e.target.value || undefined })}
              >
                <option value="">Automática</option>
                {card?.readings.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {prefs && (
            <label>
              Tamaño en habitación
              <select
                value={prefs.roomSize ? prefs.roomSize.columns + 'x' + prefs.roomSize.rows : ''}
                onChange={(e) => {
                  const [columns, rows] = e.target.value.split('x').map(Number)
                  onEdit({ ...prefs, roomSize: columns && rows ? { columns, rows } : undefined })
                }}
              >
                <option value="">Automático</option>
                {Array.from({ length: 32 }, (_, i) => {
                  const columns = (i % 8) + 1,
                    rows = Math.floor(i / 8) + 1
                  return (
                    <option key={i} value={columns + 'x' + rows}>
                      {columns} × {rows}
                    </option>
                  )
                })}
              </select>
            </label>
          )}
          {card?.readings.some((r) => r.batteryAlert) && (
            <small>El porcentaje y el aviso de batería comparten una fila en la pantalla.</small>
          )}
          {visible.map((r, i) => {
            const d = r.entity
            const checked = i < rows.length
            const disabled = !!r.attribute && !prefs?.readings.includes(d.id)
            return (
              <div key={r.id} className="row">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  aria-label={r.id}
                  onChange={(e) => {
                    if (r.attribute && prefs)
                      onEdit({
                        ...prefs,
                        readings: checked
                          ? prefs.readings.filter((k) => k !== r.id)
                          : [...prefs.readings, r.id],
                      })
                    else onEntity([d], e.target.checked)
                  }}
                />
                <div>
                  {r.name}
                  <small>{r.id}</small>
                  <small>
                    {[
                      d.missing ? 'Ausente' : discovered ? readingValue(r) : '',
                      ...(!r.attribute ? d.controls.map((c) => labels[c]) : []),
                      d.diagnostic ? 'Diagnóstico' : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </div>
                {checked && (
                  <>
                    <button
                      aria-label={'Subir ' + r.name}
                      disabled={!i}
                      onClick={() => move(i, -1)}
                    >
                      ↑
                    </button>
                    <button
                      aria-label={'Bajar ' + r.name}
                      disabled={i === rows.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      ↓
                    </button>
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
