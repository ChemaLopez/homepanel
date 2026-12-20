import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ConfigResponse, Progress } from '../domain/api.ts'
import type { PanelHistory } from '../domain/panel.ts'
import type { connection } from './home-assistant/connection.ts'
import { inventory } from './home-assistant/client.ts'
import type { panelWriter } from './configuration/save.ts'

export function server(
  host: string,
  dist: string,
  ha: ReturnType<typeof connection>,
  history: () => PanelHistory,
  save: ReturnType<typeof panelWriter>,
) {
  return createServer(async (req, res) => {
    const reply = (value: unknown, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(value))
    }
    const progress = (event: Progress) => {
      if (res.destroyed) return
      if (!res.headersSent)
        res.writeHead(200, {
          'Content-Type': 'application/x-ndjson',
          'Cache-Control': 'no-store, no-transform',
        })
      res.write(JSON.stringify(event) + '\n')
    }
    try {
      if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host))
        return reply({ error: 'Origen no permitido' }, 403)
      if (req.method === 'GET') {
        if (req.url === '/api/config')
          return reply({ ...history(), connection: ha.info } satisfies ConfigResponse)
        const path = req.url === '/' ? '/index.html' : req.url
        if (!path || !/^\/(index\.html|assets\/[\w.-]+\.(js|css|svg))$/.test(path)) return reply({}, 404)
        res.setHeader(
          'Content-Type',
          path.endsWith('.js')
            ? 'text/javascript'
            : path.endsWith('.css')
              ? 'text/css'
              : path.endsWith('.svg')
                ? 'image/svg+xml'
                : 'text/html',
        )
        res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'")
        return res.end(readFileSync(join(dist, path)))
      }
      if (
        req.method !== 'POST' ||
        req.headers.origin !== 'http://' + host ||
        req.headers['content-type'] !== 'application/json'
      )
        return reply({}, 403)
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        if (raw.length > 2000000) return reply({}, 413)
      }
      let input: unknown
      try {
        input = JSON.parse(raw)
      } catch {
        return reply({ error: 'JSON inválido' }, 400)
      }
      if (req.url === '/api/discover') return reply(await inventory(ha.resolve(input)))
      if (req.url !== '/api/draft' && req.url !== '/api/deploy') return reply({}, 404)
      const saved = await save(input, req.url === '/api/draft' ? 'draft' : 'deploy', (message, kind) =>
        progress({ message, kind }),
      )
      if (!saved) return reply({ error: 'Actualización en curso' }, 409)
      res.end()
    } catch (e) {
      const error = { error: e instanceof Error ? e.message : 'Error del configurador' }
      if (!res.headersSent) return reply(error, 400)
      progress(error)
      res.end()
    }
  })
}
