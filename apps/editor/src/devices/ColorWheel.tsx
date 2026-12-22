import type { PointerEvent } from 'react'
import type { RGB } from '@homepanel/schema/domain/device.ts'
import { marker, paint, presets, wheelColor } from './color'

interface Props {
  rgb: RGB
  pick: (color: RGB) => void
}

export function ColorWheel({ rgb, pick }: Props) {
  const { x, y } = marker(rgb)
  function sample(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    pick(
      wheelColor(
        ((event.clientX - rect.left) * 2) / rect.width - 1,
        ((event.clientY - rect.top) * 2) / rect.height - 1,
      ),
    )
  }
  return (
    <div className="spectrum">
      <div
        className="wheel"
        aria-label="Rueda de color"
        role="group"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          sample(event)
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) sample(event)
        }}
      >
        <span style={{ left: 50 + x * 50 + '%', top: 50 + y * 50 + '%', backgroundColor: paint(rgb) }} />
      </div>
      <div className="swatches">
        {presets.map(([name, color]) => (
          <button
            key={name}
            aria-label={name}
            aria-pressed={color.every((v, i) => v === rgb[i])}
            onClick={() => pick(color)}
            style={{ backgroundColor: paint(color) }}
          />
        ))}
      </div>
    </div>
  )
}
