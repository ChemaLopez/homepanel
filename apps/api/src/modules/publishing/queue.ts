import { migrateDocument, progress, work, type Work } from '@homepanel/schema'
import type { Repository } from '../../database/repository.ts'
import { generate } from '../generator/generate.ts'
import type { Settings } from '../generator/settings.ts'

/** La consola puede desconectarse sin cancelar la compilación ni la transferencia. */
export function queue(db: Repository, settings: Settings, url: string, key: string) {
  let busy = false
  async function drain() {
    if (busy) return
    busy = true
    try {
      for (let job = db.next(); job; job = db.next()) {
        const { id, action, device, raw } = job
        try {
          if (!key || device !== settings.device_name) throw Error('El token del worker o el nombre del panel no coinciden con los ajustes')
          const yaml = generate(migrateDocument(JSON.parse(raw)), settings)
          db.record(id, { kind: 'log', message: 'Proyecto generado para ' + device })
          console.log('Enviando trabajo al worker', id, action, device)
          const response = await fetch(url + '/jobs', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
            body: JSON.stringify(work.parse({ id, action, device, yaml })),
            redirect: 'error',
          })
          if (!response.ok || !response.body) throw Error(response.status + ' ' + response.statusText)
          let pending = '',
            done = false
          for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
            const lines = (pending + chunk).split('\n')
            pending = lines.pop()!
            for (const line of lines) {
              const event = progress.parse(JSON.parse(line))
              db.record(id, event)
              if (event.kind !== 'log') {
                done = true
                break
              }
            }
            if (done) break
          }
          if (!done) throw Error()
        } catch (error) {
          console.error('Fallo en el worker. Revisa la configuración y el servicio worker.', error.message)
          db.record(id, {
            kind: 'failed',
            message: 'Trabajo interrumpido. Revisa la configuración y el servicio worker.',
          })
        }
      }
    } finally {
      busy = false
    }
  }
  void drain()
  return (revision: number, action: Work['action']) => {
    const id = db.enqueue(revision, action)
    setImmediate(() => void drain())
    return { id }
  }
}

/** Reproduce eventos persistidos y continúa desde Last-Event-ID tras reconectar. */
export function stream(db: Repository, id: string, after: number) {
  let timer: ReturnType<typeof setTimeout>
  return new Response(
    new ReadableStream({
      start(controller) {
        function poll() {
          for (const e of db.events(id, after)) {
            after = Number(e.seq)
            controller.enqueue(
              new TextEncoder().encode('id: ' + after + '\ndata: ' + JSON.stringify(e) + '\n\n'),
            )
            if (e.kind !== 'log') {
              controller.close()
              return
            }
          }
          timer = setTimeout(poll, 300)
        }
        poll()
      },
      cancel() {
        clearTimeout(timer)
      },
    }),
    { headers: { 'Content-Type': 'text/event-stream', 'X-Accel-Buffering': 'no' } },
  )
}
