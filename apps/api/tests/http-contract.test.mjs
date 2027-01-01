import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { copyFile, cp, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { exampleDocument } from '@homepanel/schema'
import { endpoint } from '../src/server/core/http.ts'
import { referenceRevision } from '../src/server/core/runtime.ts'

test('Un RangeError interno da 500 y el registro contiene solo método y plantilla', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  const handler = endpoint(() => { throw new RangeError('detalle privado simulado') })
  const response = await handler({
    request: new Request('http://localhost/api/jobs/ejemplo?valor=privado'),
    routePattern: '/api/jobs/[id]',
  })
  assert.equal(response.status, 500)
  assert.deepEqual(await response.json(), { error: 'Error interno del servidor' })
  assert.deepEqual(log.mock.calls[0].arguments, ['API_INTERNAL_ERROR', 'GET', '/api/jobs/[id]'])
})

test('La revisión de referencia se lee en cada consulta', () => {
  const previous = process.env.PANEL_REFERENCE_REVISION
  try {
    delete process.env.PANEL_REFERENCE_REVISION
    assert.equal(referenceRevision(), 2)
    process.env.PANEL_REFERENCE_REVISION = '7'
    assert.equal(referenceRevision(), 7)
    process.env.PANEL_REFERENCE_REVISION = 'inválida'
    assert.ok(Number.isNaN(referenceRevision()))
  } finally {
    if (previous === undefined) delete process.env.PANEL_REFERENCE_REVISION
    else process.env.PANEL_REFERENCE_REVISION = previous
  }
})

async function listen(server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return server.address().port
}

// El servidor compilado solo recibe rutas temporales y un worker local ficticio.
test('Contrato HTTP de Astro con SQLite, eventos y descargas', async (t) => {
  const temp = await mkdtemp(join(tmpdir(), 'homepanel-http-'))
  t.after(() => rm(temp, { recursive: true, force: true }))
  const data = join(temp, 'data')
  const artifacts = join(data, 'artifacts')
  await mkdir(artifacts, { recursive: true })
  await writeFile(join(temp, 'settings.yaml'), 'device_name: [')
  const binary = Buffer.from([0, 255, 13, 10])
  const worker = createServer(async (req, res) => {
    let raw = ''
    for await (const chunk of req) raw += chunk
    const { id } = JSON.parse(raw)
    await writeFile(join(artifacts, id + '.bin'), binary)
    res.end('{"kind":"complete","message":"Simulado"}\n')
  })
  const workerPort = await listen(worker)
  t.after(() => worker.close())
  const probe = createServer()
  const port = await listen(probe)
  await new Promise((resolve) => probe.close(resolve))
  const origin = 'http://127.0.0.1:' + port
  const appRoot = fileURLToPath(new URL('../', import.meta.url))
  let args = [join(appRoot, 'dist/server/entry.mjs')]
  if (process.env.HOMEPANEL_TEST_DEV === '1') {
    // Una raíz temporal permite probar las rutas sin interferir con el editor abierto.
    await cp(join(appRoot, 'src/pages/api'), join(temp, 'src/pages/api'), { recursive: true })
    await cp(join(appRoot, 'src/server'), join(temp, 'src/server'), { recursive: true })
    await copyFile(join(appRoot, 'src/middleware.ts'), join(temp, 'src/middleware.ts'))
    await copyFile(join(appRoot, 'astro.config.mjs'), join(temp, 'astro.config.mjs'))
    await symlink(join(appRoot, '../../node_modules'), join(temp, 'node_modules'), 'dir')
    const cli = new URL('./bin/astro.mjs', import.meta.resolve('astro/package.json'))
    args = [fileURLToPath(cli), 'dev', '--host', '127.0.0.1', '--port', String(port)]
  }
  const app = spawn(process.execPath, args, {
    cwd: temp,
    env: {
      HOST: '127.0.0.1', PORT: String(port), HOMEPANEL_DATA: data, HOMEPANEL_CONFIG: temp,
      LEGACY_DRAFT: join(temp, 'ausente'), WORKER_TOKEN: 'simulado',
      WORKER_URL: 'http://127.0.0.1:' + workerPort,
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  })
  let startupError = ''
  app.stderr.on('data', (chunk) => { startupError = (startupError + chunk).slice(-2000) })
  t.after(async () => {
    if (app.exitCode === null && app.signalCode === null) {
      const closed = once(app, 'exit')
      app.kill()
      await closed
    }
  })
  const get = (path, options) => fetch(origin + '/api/' + path, { signal: AbortSignal.timeout(8000), ...options })
  const send = (method, path, body) => get(path, {
    method, headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body),
  })
  for (let attempt = 0; ; attempt++) {
    try {
      assert.equal((await get('health')).status, 200)
      break
    } catch (error) {
      if (app.exitCode !== null) throw Error(startupError || 'Astro terminó durante el arranque')
      if (attempt === 99) throw error
      await delay(50)
    }
  }
  assert.deepEqual(await (await get('health')).json(), { ok: true })
  const { paths } = await (await get('openapi.json')).json()
  const codes = (path, method) => Object.keys(paths['/api/' + path][method].responses).map(Number)
  assert.deepEqual(codes('health', 'get'), [200, 403, 500])
  assert.deepEqual(codes('ha/connect', 'post'), [200, 400, 403, 413, 500])
  assert.deepEqual(codes('designs/{id}', 'put'), [200, 400, 403, 404, 413, 500])
  for (const action of ['validate', 'build', 'publish'])
    assert.deepEqual(codes('designs/{id}/' + action, 'post'), [202, 400, 403, 404, 409, 413, 500])
  for (const path of ['screen', 'revisions']) {
    const operation = paths['/api/designs/{id}/' + path]
    assert.equal(operation.post.responses[405].headers.Allow.schema.const, 'GET, HEAD')
    assert.ok(!operation.get.responses[405])
  }
  assert.ok(paths['/api/jobs/{id}'].get.responses[404].content['application/json'])
  assert.equal(paths['/api/artifacts/{id}'].get.responses[404].content, undefined)
  assert.equal((await get('components')).status, 200)
  const brokenProfile = await get('panels')
  assert.equal(brokenProfile.status, 500)
  assert.deepEqual(await brokenProfile.json(), { error: 'Error interno del servidor' })
  for (const path of ['jobs/id-antiguo', 'jobs/id-antiguo/events'])
    assert.equal((await get(path)).status, 404)
  await copyFile(new URL('../../../firmware/settings.example.yaml', import.meta.url), join(temp, 'settings.yaml'))
  for (const path of ['panels', 'ha/connection', 'designs'])
    assert.equal((await get(path)).status, 200, path)
  assert.equal(await (await get('ha/inventory')).json(), null)
  assert.deepEqual(await (await get('ha/router')).json(), { status: 'unconfigured' })
  assert.equal((await send('POST', 'ha/connect', {})).status, 400)
  const design = 'designs/homepanel'
  assert.equal(await (await get(design)).json(), null)
  assert.equal((await get('designs/id.invalido')).status, 404)
  assert.equal((await get('ruta-desconocida')).status, 404)
  for (const path of ['screen', 'revisions']) {
    const response = await send('POST', design + '/' + path, {})
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'GET, HEAD')
  }
  assert.equal((await get('health', { method: 'HEAD' })).status, 200)
  assert.equal((await get('health', { method: 'DELETE' })).status, 403)
  const headers = { origin, 'content-type': 'application/json' }
  assert.equal((await get(design, { method: 'PUT', body: '{}' })).status, 403)
  assert.equal((await get(design, { method: 'PUT', headers, body: '{' })).status, 400)
  for (const [size, status] of [[2_000_000, 400], [2_000_001, 413]]) {
    const response = await get(design, { method: 'PUT', headers, body: ' '.repeat(size) })
    assert.equal(response.status, status)
  }
  assert.equal((await send('PUT', design, {})).status, 400)
  assert.equal((await send('PUT', design, { ...exampleDocument(), id: 'otro' })).status, 400)
  assert.equal((await send('POST', design + '/validate', { revision: 0 })).status, 400)
  const saved = await send('PUT', design, exampleDocument())
  assert.equal(saved.status, 200)
  const { revision } = await saved.json()
  assert.equal((await (await get(design + '?revision=' + revision)).json()).revision, revision)
  assert.equal((await (await get(design + '/revisions/')).json())[0].revision, revision)
  assert.equal(await (await get(design + '/screen')).json(), null)
  assert.equal((await send('POST', design + '/publish', { revision })).status, 409)
  assert.equal((await send('POST', design + '/validate', { revision: revision + 1 })).status, 404)
  assert.equal((await send('POST', design + '/otra', { revision })).status, 404)
  assert.equal((await get('jobs/ausente')).status, 404)
  assert.equal((await get('artifacts/ausente')).status, 404)
  for (const action of ['validate', 'build', 'publish']) {
    const queued = await send('POST', design + '/' + action, { revision, confirm: true })
    assert.equal(queued.status, 202)
    const { id } = await queued.json()
    const stream = await get('jobs/' + id + '/events')
    assert.equal(stream.headers.get('content-type'), 'text/event-stream')
    assert.equal(stream.headers.get('x-accel-buffering'), 'no')
    const events = await stream.text()
    assert.match(events, /"kind":"complete"/)
    const cursor = events.match(/^id: (\d+)/)[1]
    const replay = await get('jobs/' + id + '/events', { headers: { 'Last-Event-ID': cursor } })
    assert.ok(!(await replay.text()).startsWith('id: ' + cursor + '\n'))
    assert.equal((await (await get('jobs/' + id)).json()).status, 'complete')
    const manifest = await get('artifacts/' + id + '/manifest.json')
    if (action === 'build') assert.equal((await manifest.json()).builds[0].parts[0].path, '/api/artifacts/' + id)
    else assert.equal(manifest.status, 404)
    if (action === 'validate') continue
    const file = await get('artifacts/' + id)
    assert.equal(file.headers.get('content-type'), 'application/octet-stream')
    assert.match(file.headers.get('content-disposition'), action === 'build' ? /factory\.bin/ : /ota\.bin/)
    assert.deepEqual(Buffer.from(await file.arrayBuffer()), binary)
    await rm(join(artifacts, id + '.bin'))
    const missingFile = await get('artifacts/' + id)
    assert.equal(missingFile.status, 500)
    assert.deepEqual(await missingFile.json(), { error: 'Error interno del servidor' })
  }

  // Las filas históricas pueden contener identificadores o documentos ajenos al contrato actual.
  const db = new DatabaseSync(join(data, 'homepanel.sqlite'))
  try {
    db.prepare("INSERT INTO jobs(id, status) VALUES ('id-antiguo', 'complete')").run()
    for (const path of ['jobs/id-antiguo', 'jobs/id-antiguo/events'])
      assert.equal((await get(path)).status, 404)
    db.prepare("UPDATE design_revisions SET document = '{}' WHERE revision = ?").run(revision)
    assert.equal((await get(design)).status, 500)
  } finally {
    db.close()
  }
  assert.match(startupError, /API_INTERNAL_ERROR GET \/api\/artifacts\/\[id\]/)
  assert.ok(!startupError.includes(data))
})
