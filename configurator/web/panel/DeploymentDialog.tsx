import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ProgressKind } from '../../domain/api.ts'
import './deployment.css'

export interface LogEntry {
  time: number
  message: string
  kind: ProgressKind
}
interface Props {
  lines: LogEntry[]
  running: boolean
  error: string
  onDismiss: () => void
}

const clock = new Intl.DateTimeFormat('es-ES', { timeStyle: 'medium' })
function elapsed(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':')
}

export function DeploymentDialog({ lines, running, error, onDismiss }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const output = useRef<HTMLPreElement>(null)
  const follow = useRef(true)
  const [seconds, setSeconds] = useState(0)
  const [copy, setCopy] = useState('Copiar registro')
  const start = lines[0]?.time ?? Date.now()
  const stage = lines.findLast((entry) => entry.kind !== 'log')
  const confirmed = stage?.kind === 'complete'
  const state = running ? 'running' : confirmed ? 'success' : 'failure'
  const log =
    lines.map((entry) => clock.format(entry.time) + '  ' + entry.message).join('\n') +
    (error ? '\nError · ' + error : '')

  useEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => modal.close()
  }, [])
  useEffect(() => {
    if (!running) return
    const tick = () => setSeconds(Math.floor((Date.now() - start) / 1000))
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [running, start])
  useEffect(() => {
    const node = output.current
    if (node && follow.current) node.scrollTop = node.scrollHeight
  }, [log])

  async function copyLog() {
    try {
      await navigator.clipboard.writeText(log)
      setCopy('Copiado')
      window.setTimeout(() => setCopy('Copiar registro'), 1800)
    } catch {
      const range = document.createRange()
      range.selectNodeContents(output.current!)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      setCopy('Usa Ctrl+C')
    }
  }

  return createPortal(
    <dialog
      ref={dialog}
      className={'ota ' + state}
      aria-labelledby="ota-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!running) onDismiss()
      }}
    >
      <div className="row">
        <h2 id="ota-title">Actualización OTA</h2>
        <span className="ota-time">{elapsed(seconds)}</span>
      </div>
      <div className="ota-status" role="status">
        <span aria-hidden="true">{running ? '' : confirmed ? '✓' : '!'}</span>
        {state === 'failure' ? 'Actualización sin confirmar' : stage?.message}
      </div>
      {running && <p>Mantén el panel encendido y esta ventana abierta.</p>}
      {error && (
        <p role="alert" className="error">
          {confirmed ? 'El panel respondió, pero no se pudo actualizar el historial. ' : ''}
          {error}
        </p>
      )}
      <pre
        ref={output}
        tabIndex={0}
        role="log"
        aria-label="Registro de ESPHome"
        aria-live="off"
        onScroll={(e) => {
          const el = e.currentTarget
          follow.current = el.scrollHeight - el.clientHeight - el.scrollTop < 30
        }}
      >
        {log}
      </pre>
      <div className="row">
        <button type="button" onClick={copyLog}>
          {copy}
        </button>
        <button type="button" className="primary" disabled={running} onClick={onDismiss}>
          Cerrar
        </button>
      </div>
    </dialog>,
    document.body,
  )
}
