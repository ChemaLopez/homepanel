import { useLayoutEffect, useRef } from 'react'
import { DndContext, PointerSensor, useDraggable, useSensor, useSensors } from '@dnd-kit/core'
import { appearance, homeFrame, type Component, type PanelDocument } from '@homepanel/schema'
import { NativePanel } from '../preview/NativePanel'
import type { PanelConfig } from '@homepanel/schema/domain/panel.ts'
import { Screen, Header, type Tab } from '../preview/Screen'
import { useEditor } from '../store/editor'

// Esta capa solo selecciona y mueve. El contenido siempre lo pinta LVGL.
function Handle({
  c,
  scale,
  frame,
}: {
  frame: ReturnType<typeof homeFrame>
  c: Component
  scale: number
}) {
  const selected = useEditor((state) => state.selected)
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: c.id })
  const { bounds, label, radius } = appearance(c, frame)
  const ghost = useRef<HTMLCanvasElement>(null)
  const moving = !!transform
  const { left, top, width, height } = bounds
  useLayoutEffect(() => {
    // Recortar los píxeles existentes para que el arrastre tampoco tenga una vista propia.
    const copy = ghost.current
    const source = copy?.closest('.editing')?.querySelector<HTMLCanvasElement>('canvas.lvgl')
    if (copy && source)
      copy.getContext('2d')?.drawImage(source, left, top, width, height, 0, 0, width, height)
  }, [moving, left, top, width, height])
  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      aria-label={label}
      onClick={() => useEditor.setState({ selected: c.id })}
      className={'piece ' + (selected === c.id ? 'picked' : '')}
      style={{
        ...bounds,
        borderRadius: radius,
        transform: transform
          ? 'translate(' + transform.x / scale + 'px,' + transform.y / scale + 'px)'
          : undefined,
        zIndex: transform ? 3 : 1,
      }}
    >
      {moving && (
        <canvas
          ref={ghost}
          width={width}
          height={height}
          style={{ display: 'block', opacity: 0.85 }}
        />
      )}
    </button>
  )
}

export function Canvas({
  scale,
  simulate,
  config,
  example,
  fictional = false,
  initialPage,
  initialTab,
  initialDetail,
  roomSlots,
  offline,
}: {
  scale: number
  example?: PanelDocument
  fictional?: boolean
  initialPage?: string
  initialTab?: Tab
  roomSlots?: number | undefined
  initialDetail?: string
  offline?: boolean
  simulate: boolean
  config: PanelConfig
}) {
  const editor = useEditor()
  const { update } = editor
  const doc = example ?? editor.doc
  const page =
    initialPage ??
    example?.pages.find((p) => p.components.some((c) => c.id === initialDetail))?.id ??
    example?.homePage ??
    editor.page
  const p = doc.pages.find((p) => p.id === page)!
  const frame = homeFrame(doc, page)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))
  return (
    <div style={{ width: 1024 * scale, height: 600 * scale, margin: 'auto' }}>
      <div className="panel" style={{ transform: 'scale(' + scale + ')' }}>
        {simulate ? (
          <Screen
            config={config}
            example={fictional}
            initialTab={initialTab}
            roomSlots={roomSlots}
            initialDetail={initialDetail}
            offline={offline}
            doc={doc}
            page={page}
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
                      column: l.column + Math.round(delta.x / (frame.cell * scale)),
                      row: l.row + Math.round(delta.y / (114 * scale)),
                    },
                  })
                }}
              >
                <div
                  className="surface editing"
                  onClick={(e) => {
                    if (e.target === e.currentTarget) useEditor.setState({ selected: undefined })
                  }}
                >
                  <NativePanel doc={doc} config={config} page={page} />
                  {p.components.map((c) => (
                    <Handle key={c.id} frame={frame} c={c} scale={scale} />
                  ))}
                </div>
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
