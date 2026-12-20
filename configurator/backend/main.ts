import { resolve } from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { connection } from './home-assistant/connection.ts'
import { panelStore } from './configuration/store.ts'
import { panelWriter } from './configuration/save.ts'
import { installer } from './firmware/deploy.ts'
import { server } from './http.ts'

const root = resolve(import.meta.dirname, '..')
const envFile = resolve(root, '.env')
const local = existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')) : {}
const firmware = resolve(root, '../firmware')
const esphome = resolve(
  root,
  process.platform === 'win32' ? '../.venv/Scripts/esphome.exe' : '../.venv/bin/esphome',
)
const store = panelStore(firmware, resolve(root, 'private'))
const save = panelWriter(store, installer(firmware, esphome))
const host = '127.0.0.1:4173'
server(
  host,
  resolve(root, 'web/dist'),
  connection({ ...local, ...process.env }),
  store.history,
  save,
).listen(4173, '127.0.0.1', () => console.log('HomePanel · http://' + host))
