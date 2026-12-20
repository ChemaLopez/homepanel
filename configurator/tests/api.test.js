import { test } from 'node:test'
import assert from 'node:assert/strict'
import { save } from '../web/api.ts'

test('el cliente procesa mensajes de progreso divididos y recupera el historial', async (t) => {
  const config = { version: 1, devices: [], todo: 'todo.prueba' }
  const history = { config, active: false, previous: false }
  const messages = []
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    if (path === '/api/config') return Response.json(history)
    assert.equal(path, '/api/draft')
    assert.deepEqual(JSON.parse(options.body), config)
    return new Response(
      new ReadableStream({
        start(controller) {
          for (const chunk of ['{"message":"Guar', 'dando"}\n{"message":"Listo"}']) {
            controller.enqueue(new TextEncoder().encode(chunk))
          }
          controller.close()
        },
      }),
    )
  })
  assert.deepEqual(await save('draft', config, (m) => messages.push(m)), history)
  assert.deepEqual(messages, ['Guardando', 'Listo'])
})

test('propaga errores de instalación al editor', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{"error":"Error OTA"}\n'))
  await assert.rejects(
    save('deploy', {}, () => {}),
    /Error OTA/,
  )
})

test('la transferencia al 100 % no confirma por sí sola el éxito de la OTA', async (t) => {
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('{"message":"Transferencia OTA · 100 %","kind":"log"}\n'),
  )
  await assert.rejects(
    save('deploy', {}, () => {}),
    /interrumpió/,
  )
})

test('envía las fases, los detalles y la confirmación al registro en orden', async (t) => {
  const events = [
    { message: 'Compilando' },
    { message: 'Paso 1', kind: 'log' },
    { message: 'Reconectado', kind: 'complete' },
  ]
  t.mock.method(globalThis, 'fetch', async (path) =>
    path === '/api/config'
      ? Response.json({})
      : new Response(events.map((event) => JSON.stringify(event)).join('\n')),
  )
  const log = []
  await save('deploy', {}, (message, kind) => log.push([message, kind]))
  assert.deepEqual(
    log,
    events.map(({ message, kind }) => [message, kind]),
  )
})
