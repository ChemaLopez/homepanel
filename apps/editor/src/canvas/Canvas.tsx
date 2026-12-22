import { DndContext, PointerSensor, useDraggable, useSensor, useSensors } from '@dnd-kit/core'
import { useEffect, useState } from 'react'
import {
  appearance,
  panelFonts,
  source,
  type Component,
  type PanelDocument,
} from '@homepanel/schema'
import { climateLabel } from '@homepanel/schema/domain/climate.ts'
import { cards, summary } from '@homepanel/schema/domain/card.ts'
import { displayed, available } from '@homepanel/schema/domain/device.ts'
import type { PanelConfig } from '@homepanel/schema/domain/panel.ts'
import { Screen, Header } from '../preview/Screen'
import { useEditor } from '../store/editor'

import { pictureUrl } from '../preview/icons'

function value(c: Component, config: PanelConfig, clock: string, styled: boolean) {
  const b = source(c)
  if (c.type === 'clock') return clock
  const d = config.devices.find((d) => d.id === b?.entityId)
  if (!d) return ''
  if (!available(d.state)) return 'No disponible'
  if (b?.attribute === 'brightness' && d.domain === 'light')
    return d.brightness == null ? '--' : Math.round((d.brightness * 100) / 255) + ' %'
  if (d.domain === 'climate' && b?.attribute && b.attribute !== 'brightness')
    return d[b.attribute] == null
      ? 'No disponible'
      : d[b.attribute] + ' ' + (b.attribute === 'current_humidity' ? '%' : (d.unit ?? '°'))
  if (c.type === 'device' || c.type === 'strip')
    return summary(cards(config).find((x) => x.device.entities.includes(d))!)
  if (d.domain === 'light' && !c.properties.showBrightness)
    return d.state === 'on' ? 'Encendido' : 'Apagado'
  if (d.domain === 'cover' && styled && d.current_position != null) return d.current_position + ' %'
  if (d.domain === 'climate') return climateLabel(d.hvac_action || d.state!)
  return displayed(d)
}

type Activate = (entity?: string, area?: string) => void
function Tile({
  c,
  config,
  clock,
  scale,
  activate,
  pending,
  offline,
}: {
  c: Component
  config: PanelConfig
  clock: string
  scale: number
  pending?: number
  offline?: boolean
  activate?: Activate
}) {
  const { selected } = useEditor()
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: c.id,
    disabled: !!activate,
  })
  const props = c.properties
  const { label, bounds, background, radius, face } = appearance(c)
  const detail =
    c.type === 'todo'
      ? String(pending ?? '--')
      : offline && source(c)
        ? 'Sin conexión'
        : value(c, config, clock, !!face)
  const small =
    face && face.textWidth < 220 && (detail === 'Sin conexión' || detail === 'No disponible')
  const big = face?.digits && /^[0-9., °CF%-]+$/.test(detail)
  function click() {
    if (!activate) return useEditor.setState({ selected: c.id })
    if (c.type === 'navigation') useEditor.setState({ page: props.target })
    else if (c.type === 'room' || source(c)) activate(source(c)?.entityId, props.target)
  }
  return (
    <button
      ref={setNodeRef}
      {...(activate ? {} : attributes)}
      {...(activate ? {} : listeners)}
      onClick={click}
      className={'piece ' + (!activate && selected === c.id ? 'picked' : '')}
      style={{
        ...bounds,
        background,
        borderRadius: radius,
        color: props.accentColor,
        transform: transform
          ? 'translate(' + transform.x / scale + 'px,' + transform.y / scale + 'px)'
          : undefined,
        zIndex: transform ? 3 : 1,
      }}
    >
      {face ? (
        <>
          {face.picture && (
            <img
              alt=""
              draggable={false}
              src={pictureUrl(face.picture)}
              style={{ left: face.iconX, top: face.iconY }}
            />
          )}
          <span
            style={{
              left: face.left,
              top: face.titleY,
              width: face.textWidth,
              color: face.titleColor,
              fontSize: panelFonts.body,
              lineHeight: '32px',
            }}
          >
            {label}
          </span>
          {detail && (
            <span
              style={{
                left: face.left,
                top: face.valueY,
                width: face.textWidth,
                color: face.valueColor,
                fontSize: small ? panelFonts.body : big ? panelFonts.digits : panelFonts.value,
                lineHeight: big ? '68px' : '42px',
              }}
            >
              {detail}
            </span>
          )}
        </>
      ) : (
        <>
          {label}
          {detail && (
            <>
              <br />
              {detail}
            </>
          )}
        </>
      )}
    </button>
  )
}

export function Canvas({
  scale,
  simulate,
  config,
  demo,
  offline,
}: {
  scale: number
  demo?: PanelDocument
  offline?: boolean
  simulate: boolean
  config: PanelConfig
}) {
  const editor = useEditor()
  const { update } = editor
  const doc = demo ?? editor.doc
  const page = demo?.homePage ?? editor.page
  const [clock, tick] = useState('')
  useEffect(() => {
    const refresh = () =>
      tick(new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }))
    refresh()
    const timer = setInterval(refresh, 5000)
    return () => clearInterval(timer)
  }, [])
  const p = doc.pages.find((p) => p.id === page)!
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))
  const content = (config: PanelConfig, activate?: Activate, pending?: number) => (
    <div
      className={'surface ' + (activate ? '' : 'editing')}
      onClick={(e) => {
        if (!activate && e.currentTarget === e.target) useEditor.setState({ selected: undefined })
      }}
    >
      {p.components.map((c) => (
        <Tile key={c.id} {...{ c, config, clock, scale, activate, pending, offline }} />
      ))}
    </div>
  )
  return (
    <div style={{ width: 1024 * scale, height: 600 * scale, margin: 'auto' }}>
      <div className="panel" style={{ transform: 'scale(' + scale + ')' }}>
        {simulate ? (
          <Screen
            config={config}
            demo={!!demo}
            minimal={demo?.id === 'minimal'}
            offline={offline}
            renderHome={content}
            resetHome={() => !demo && useEditor.setState({ page: doc.homePage })}
          />
        ) : (
          <div className="frame">
            <div className="screen">
              <Header />
              <DndContext
                sensors={sensors}
                onDragEnd={({ active, delta }) => {
                  const c = p.components.find((c) => c.id === active.id)!
                  const l = c.layout
                  update(c.id, {
                    layout: {
                      ...l,
                      column: l.column + Math.round(delta.x / (128 * scale)),
                      row: l.row + Math.round(delta.y / (114 * scale)),
                    },
                  })
                }}
              >
                {content(config)}
              </DndContext>
              <nav>
                {['Inicio', 'Habitaciones', 'Tareas', 'Ajustes'].map((name, i) => (
                  <button disabled className={i ? '' : 'lit'} key={name}>
                    {name}
                  </button>
                ))}
              </nav>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
