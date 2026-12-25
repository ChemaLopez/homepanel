import { useEffect, useRef, useState } from 'react'
import { pageOrder, panelModel, type PanelDocument } from '@homepanel/schema'
import type { PanelConfig } from '@homepanel/schema/domain/panel.ts'

type Model = ReturnType<typeof panelModel>
interface Renderer {
  init(records: Model['records'], page: number): void
  selectPage(page: number): void
  navigate(tab: number): void
  update(item: number, slot: number, value: string): void
  cancelPointer(): void
  pointer(x: number, y: number, down: boolean): void
  frame(delta: number, online: boolean, pending: number, clock: string, detail: number): number
  bitmap(): Uint8Array | null
  detailOpen(): boolean
  close(): void
}

const path = '/studio/renderer.js'
let factory: Promise<() => Promise<Renderer>> | undefined
async function load() {
  factory ??= Promise.all([
    import(/* @vite-ignore */ path),
    fetch('/studio/renderer.wasm').then((r) => r.arrayBuffer()),
  ]).then(
    ([module, wasmBinary]) =>
      () =>
        module.default({ wasmBinary }),
  )
  return (await factory)()
}

// Las miniaturas conservan solo los píxeles. Nunca se mantienen 32 motores activos.
let queue = Promise.resolve()
type Props = {
  doc: PanelDocument
  config?: PanelConfig
  page?: string
  roomSlots?: number | undefined
  tab?: number
  offline?: boolean
  initialDetail?: string | undefined
  pending?: number
  visit?: number
  onTab?: (tab: number) => void
}

export function NativePanel(props: Props) {
  const { doc, page } = props
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef(props)
  latest.current = props
  const [failed, fail] = useState(false)
  const interactive = !!props.onTab
  useEffect(() => {
    const target = canvas.current!
    const ctx = target.getContext('2d', { alpha: false })!
    const abort = new AbortController()
    const { signal } = abort
    let timer: number
    async function start() {
      if (signal.aborted) return
      const renderer = await load()
      if (signal.aborted) return
      const { records, subscriptions, home } = panelModel(doc.selection, doc, props.roomSlots)
      renderer.init(records, home)
      const order = pageOrder(doc)
      const buffer = ctx.createImageData(1024, 456)
      let last = performance.now()
      let current: PanelConfig | undefined
      let previous: string[] = []
      let tab = -1,
        visit = -1
      let detail = doc.pages
        .flatMap((p) => p.components)
        .findIndex((c) => c.id === latest.current.initialDetail)
      function draw() {
        const {
          config = doc.selection,
          offline,
          pending = 0,
          onTab,
          visit: nextVisit = 0,
          tab: next = 0,
        } = latest.current
        if (visit !== nextVisit || tab !== next) {
          tab = next
          visit = nextVisit
          renderer.navigate(tab)
          if (!visit && page && !tab) renderer.selectPage(order.indexOf(page))
        }
        if (config !== current) {
          current = config
          const devices = new Map(config.devices.map((d) => [d.id, d]))
          previous = subscriptions.map(({ item, slot, attribute, entity }, index) => {
            const device = devices.get(entity)
            const raw = device && Reflect.get(device, attribute ?? 'state')
            const value = Array.isArray(raw) ? JSON.stringify(raw) : String(raw ?? '')
            if (previous[index] !== value) renderer.update(item, slot, value)
            return value
          })
        }
        const now = performance.now()
        const clock = new Date().toTimeString().slice(0, 5)
        const shown = renderer.frame(
          Math.round(now - last),
          !offline,
          offline ? -1 : pending,
          clock,
          detail,
        )
        detail = -1
        last = now
        if (shown !== tab) {
          tab = shown
          onTab?.(tab)
        }
        const pixels = renderer.bitmap()
        if (pixels) {
          buffer.data.set(pixels)
          ctx.putImageData(buffer, 0, 0)
        }
      }
      draw()
      if (!interactive) return
      function point(e: PointerEvent) {
        if (!e.isPrimary) return
        if (e.type === 'pointerdown') target.setPointerCapture(e.pointerId)
        if (!target.hasPointerCapture(e.pointerId)) return
        if (e.type === 'pointercancel') return renderer.cancelPointer()
        const rect = target.getBoundingClientRect()
        renderer.pointer(
          Math.floor(((e.clientX - rect.left) * 1024) / rect.width),
          Math.floor(((e.clientY - rect.top) * 456) / rect.height),
          e.type === 'pointerdown' || e.type === 'pointermove',
        )
      }
      for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const)
        target.addEventListener(type, point, { signal })
      window.addEventListener(
        'keydown',
        (e) => {
          if (
            e.key === 'Escape' &&
            target.closest('dialog') === document.querySelector('dialog[open]') &&
            renderer.detailOpen()
          ) {
            e.preventDefault()
            renderer.close()
          }
        },
        { signal },
      )
      timer = window.setInterval(draw, 32)
    }
    const error = () => {
      if (!signal.aborted) fail(true)
    }
    if (interactive) start().catch(error)
    else queue = queue.then(start).catch(error)
    return () => {
      abort.abort()
      clearInterval(timer)
    }
  }, [doc, page, interactive, props.roomSlots, interactive ? undefined : props.config])
  if (failed)
    return <p role="alert">No se ha podido cargar el visor LVGL. Vuelve a compilar Studio.</p>
  return (
    <canvas
      className="lvgl"
      width={1024}
      height={456}
      ref={canvas}
      aria-label="Pantalla Minimal"
      style={{
        touchAction: 'none',
        display: 'block',
        pointerEvents: interactive ? 'auto' : 'none',
      }}
    />
  )
}
