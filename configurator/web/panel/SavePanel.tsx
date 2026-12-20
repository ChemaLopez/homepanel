import type { PanelConfig, PanelHistory } from '../../domain/panel.ts'
import { useState } from 'react'
import { DeploymentDialog, type LogEntry } from './DeploymentDialog'
import type { SaveMode, Report } from '../../domain/api.ts'

interface Props {
  busy: boolean
  history: PanelHistory
  onRestore: (config: PanelConfig) => void
  onSave: (mode: SaveMode, report?: Report) => void
  error: string
  message: string
}
export function SavePanel({
  busy,
  history: { active, previous },
  onRestore,
  onSave,
  error,
  message,
}: Props) {
  const [lines, setLines] = useState<LogEntry[]>([])
  function deploy() {
    setLines([{ time: Date.now(), message: 'Preparando la actualización…', kind: 'stage' }])
    onSave('deploy', (message, kind = 'stage') => {
      const entry = { time: Date.now(), message, kind }
      setLines((current) => [...current, entry])
    })
  }
  return (
    <section>
      <div className="actions">
        {active && <button onClick={() => onRestore(active)}>Última OTA</button>}
        {previous && <button onClick={() => onRestore(previous)}>Recuperar anterior</button>}
        <button onClick={() => onSave('draft')}>Guardar borrador</button>
        <button className="primary" onClick={deploy}>
          Guardar y actualizar por OTA
        </button>
      </div>
      <p role="status" className={error ? 'error' : ''}>
        {error || message || 'El borrador genera el YAML sin instalarlo.'}
      </p>
      {lines.length > 0 && (
        <DeploymentDialog lines={lines} running={busy} error={error} onDismiss={() => setLines([])} />
      )}
    </section>
  )
}
