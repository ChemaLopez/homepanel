import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, readFileSync, copyFileSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { connection } from '../backend/home-assistant/connection.ts'
import { panelStore } from '../backend/configuration/store.ts'
import { panelWriter } from '../backend/configuration/save.ts'
import { server } from '../backend/http.ts'

const ha = connection({
  HOME_ASSISTANT_URL: 'https://demo.local/ha/',
  HOME_ASSISTANT_API_KEY: 'fake-key',
})
test('el token manual prevalece y el token del servidor queda vinculado a su URL', () => {
  assert.deepEqual(ha.info, { url: 'https://demo.local/ha', hasToken: true })
  assert.equal(ha.resolve({ url: ha.info.url, token: '' }).token, 'fake-key')
  assert.equal(ha.resolve({ token: 'manual' }).token, 'manual')
  assert.equal(ha.resolve({ url: 'https://otra.local', token: 'manual' }).token, 'manual')
  for (const url of ['https://otra.local', 'http://demo.local/ha', 'https://demo.local/otro'])
    assert.throws(() => ha.resolve({ url, token: '' }), /token/)
  const manual = connection({})
  assert.equal(manual.info.hasToken, false)
  assert.throws(() => manual.resolve({}), /token/)
  assert.equal(manual.resolve({ url: 'http://localhost:8123', token: 'manual' }).token, 'manual')
})

function tempStore(t) {
  const dir = mkdtempSync(join(tmpdir(), 'panel-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  copyFileSync(
    new URL('../../firmware/settings.example.yaml', import.meta.url),
    join(dir, 'settings.yaml'),
  )
  return panelStore(dir, join(dir, 'private'))
}

test('la respuesta de configuración solo contiene la URL y el indicador de token', async (t) => {
  const store = tempStore(t)
  const app = server('127.0.0.1:4173', '', ha, store.history, () => {
    throw Error('No procede guardar')
  })
  const response = await new Promise((resolve) =>
    app.emit(
      'request',
      { method: 'GET', url: '/api/config', headers: { host: '127.0.0.1:4173' } },
      { writeHead() {}, end: resolve },
    ),
  )
  assert.equal(response.includes('fake-key'), false)
  assert.deepEqual(JSON.parse(response).connection, ha.info)
})

test('borrador, copia anterior y rechazo de datos inválidos antes de escribir', async (t) => {
  const store = tempStore(t)
  const save = panelWriter(store, () => {
    throw Error('No procede instalar')
  })
  const config = store.history().config
  const report = () => {}
  await save(config, 'draft', report)
  const next = structuredClone(config)
  next.devices[0].state = 'on'
  next.devices[0].alias = 'Lámpara'
  await save(next, 'draft', report)
  assert.deepEqual(store.history().previous, config)
  assert.equal(store.history().config.devices[0].state, undefined)
  await assert.rejects(save({ ...next, todo: 'sensor.x' }, 'draft', report), /lista/)
  assert.equal(store.history().config.devices[0].alias, 'Lámpara')
  assert.equal(store.history().active, false)
  assert.equal(existsSync(store.candidate), false)
})

test('una OTA simulada bloquea escrituras concurrentes y conserva la última versión tras un fallo', async (t) => {
  const store = tempStore(t)
  const config = store.history().config
  const report = () => {}
  let success = true
  const save = panelWriter(store, async (device, path) => {
    writeFileSync(path, success ? 'primero' : 'segundo')
    if (!success) throw Error('Falló la reconexión')
  })
  const operation = save(config, 'deploy', report)
  assert.equal(await save(config, 'draft', report), false)
  assert.equal(await operation, true)
  success = false
  await assert.rejects(save({ ...config, devices: [] }, 'deploy', report), /reconexión/)
  assert.deepEqual(store.history().active, config)
  assert.equal(readFileSync(join(store.candidate, '../active.bin'), 'utf8'), 'primero')
  assert.equal(await save(config, 'draft', report), true)
})

test('el registro interpreta el progreso de ESPHome y omite credenciales y comandos', async () => {
  const { Readable } = await import('node:stream')
  const { finished } = await import('node:stream/promises')
  const { forwardLog } = await import('../backend/firmware/log.ts')
  const stream = Readable.from([
    '\x1b[32mINFO Compilando\x1b[0m\n[1/200] Building CXX\r[10/200] cd /tmp\r',
    '[11/200] Building CXX\nINFO password: privada\nssid: privada\nINFO API_KEY=privada\n',
    '\rUploading: [====   ] 5',
    '0%\rUploading: [=======] 100% Done...\r\nERROR Se perdió la conexión',
  ])
  const log = []
  forwardLog(stream, (line) => log.push(line))
  await finished(stream)
  assert.deepEqual(log, [
    'INFO Compilando',
    'Compilación · 1 de 200 pasos',
    'Compilación · 10 de 200 pasos',
    'Transferencia OTA · 50 %',
    'Transferencia OTA · 100 %',
    'ERROR Se perdió la conexión',
  ])
})
