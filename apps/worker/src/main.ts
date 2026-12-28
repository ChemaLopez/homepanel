import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { work, type Progress } from '@homepanel/schema'
import { execute } from './jobs/execute.ts'

const key = process.env.WORKER_TOKEN
if (!key) throw Error('Configura WORKER_TOKEN')
let busy = false
createServer(async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/jobs' || req.headers.authorization !== 'Bearer ' + key) {
    res.writeHead(403).end()
    return
  }
  if (busy) {
    res.writeHead(409).end()
    return
  }
  busy = true
  try {
    let raw = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > 8000000) {
        res.writeHead(413).end()
        return
      }
    }
    const job = work.parse(JSON.parse(raw))
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson' })
    const send = (kind: Progress['kind'], message: string) =>
      res.write(JSON.stringify({ kind, message }) + '\n')
    try {
      await execute(job, resolve('firmware'), resolve(process.env.HOMEPANEL_DATA || '.homepanel'), (message) =>
        send('log', message),
      )
      send(
        'complete',
        job.action === 'publish' ? 'OTA confirmada en el puerto 6053' : 'Trabajo completado',
      )
    } catch (error:any) {
      console.log('Error en el worker', error instanceof Error ? error.stack : (error as () => string)())
      send(
        'failed',
        error instanceof Error &&
          /^(Falló esphome|OTA enviada|No se pudo ejecutar|Revisa PANEL_IP)/.test(error.message)
          ? error.message
          : 'Revisa los archivos de configuración y los artefactos',
      )
    }
    res.end()
  } catch {
    res.writeHead(400).end()
  } finally {
    busy = false
  }
}).listen(Number(process.env.WORKER_PORT || 8081), process.env.WORKER_HOST || '127.0.0.1')
