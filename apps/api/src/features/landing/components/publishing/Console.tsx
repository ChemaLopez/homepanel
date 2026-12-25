import { useEffect, useRef, useState } from 'react'
import { progress, type Work } from '@homepanel/schema'
import { api, note } from '../api'

export function Console({
  save,
  onPublished,
}: {
  save: () => Promise<number>
  onPublished: () => Promise<void>
}) {
  const [lines, log] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [result, finish] = useState<{ id: string; action: Work['action'] }>()
  const stream = useRef<EventSource | null>(null)
  const output = useRef<HTMLPreElement>(null)
  useEffect(() => () => stream.current?.close(), [])
  useEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight
  }, [lines])
  async function submit(action: Work['action']) {
    const ota = action === 'publish'
    setBusy(true)
    finish(undefined)
    log(['Preparando revisión…'])
    try {
      const panels = await api<{ id: string; active: boolean }[]>('panels')
      const target = panels.find((p) => p.active)
      if (!target) throw Error('No hay un panel activo')
      const revision = await save()
      const label = 'Revisión ' + revision + ' · ' + target.id
      if (ota && !window.confirm(label + '\n¿Reemplazar el firmware de esta pantalla por OTA?')) {
        log([label, 'Instalación cancelada'])
        setBusy(false)
        return
      }
      const { id } = await api<{ id: string }>('designs/homepanel/' + action, {
        revision,
        confirm: ota,
      })
      log([label, 'Trabajo en cola'])
      const events = (stream.current = new EventSource('/api/jobs/' + id + '/events'))
      events.onmessage = (e) => {
        const { kind, message } = progress.parse(JSON.parse(e.data))
        log((prev) => [...prev.slice(-150), message])
        if (kind !== 'log') {
          events.close()
          setBusy(false)
          if (kind === 'complete') {
            finish({ id, action })
            if (ota) {
              log((prev) => [...prev, 'Publicación confirmada · ' + label])
              void onPublished().catch(() =>
                log((prev) => [...prev, 'No se pudo actualizar Historial']),
              )
            }
          }
        }
      }
      events.onerror = () =>
        log((prev) => [...prev, 'Sin conexión con la consola. Comprobando el trabajo…'])
    } catch (error) {
      log([note(error)])
      setBusy(false)
    }
  }
  return (
    <section className="console">
      <h2>Publicación</h2>
      <p>
        Si hay cambios se guardará una nueva revisión. OTA valida, compila e instala esa misma
        revisión.
      </p>
      {(['validate', 'build', 'publish'] as const).map((a, i) => (
        <button disabled={busy} key={a} onClick={() => submit(a)}>
          {['Validar', 'Compilar para USB', 'Instalar por OTA'][i]}
        </button>
      ))}
      <pre ref={output} role="status">
        {lines.join('\n')}
      </pre>
      {result && result.action !== 'validate' && (
        <a href={'/api/artifacts/' + result.id}>Descargar binario</a>
      )}
      {result?.action === 'build' && <a href={'/usb?job=' + result.id}>Instalar por USB →</a>}
    </section>
  )
}
