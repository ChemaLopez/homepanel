import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { extname } from 'node:path'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
}

// Sirve solo la página compilada y sus recursos estáticos en la interfaz local.
createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://127.0.0.1:4192')
  const page = pathname === '/catalogo' || pathname === '/catalogo/'
  const asset = /^\/_astro\/[\w.-]+$/.test(pathname) || pathname === '/favicon.svg'
  if ((request.method !== 'GET' && request.method !== 'HEAD') || (!page && !asset)) {
    response.writeHead(404).end()
    return
  }
  const filename = page ? '/catalogo/index.html' : pathname
  const file = createReadStream(new URL('./dist' + filename, import.meta.url))
  file.on('error', () => response.writeHead(404).end())
  file.on('open', () => {
    response.writeHead(200, { 'Content-Type': types[extname(filename)] ?? 'application/octet-stream' })
    if (request.method === 'HEAD') {
      file.destroy()
      response.end()
    } else {
      file.pipe(response)
    }
  })
}).listen(4192, '127.0.0.1')
