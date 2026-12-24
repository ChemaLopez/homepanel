import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const firmware = resolve(import.meta.dirname, '../../../firmware')
const config = process.env.HOMEPANEL_CONFIG || firmware

/** Prepara las plantillas una sola vez. La creación exclusiva protege las claves existentes. */
function prepare(name: string): void {
  const file = resolve(config, name + '.yaml')
  if (existsSync(file)) return
  const template = readFileSync(resolve(firmware, name + '.example.yaml'), 'utf8')
  const content = template
    .replace('GENERAR_CLAVE_BASE64', randomBytes(32).toString('base64'))
    .replace('GENERAR_CLAVE_OTA', randomBytes(24).toString('hex'))
  writeFileSync(file, content, { mode: 0o600, flag: 'wx' })
}

prepare('secrets')
prepare('settings')
console.log('Revisa la WiFi en secrets.yaml y el nombre del panel en settings.yaml.')
