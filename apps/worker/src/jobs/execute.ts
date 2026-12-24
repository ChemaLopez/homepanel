import { copyFileSync, cpSync, mkdirSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { isIP } from 'node:net'
import type { Work } from '@homepanel/schema'
import { run, reconnect } from '../esphome/esphome.ts'

/** Solo copia fuentes públicas y usa un directorio de compilación persistente y exclusivo. */
export async function execute(
  job: Work,
  root: string,
  storage: string,
  report: (message: string) => void,
) {
  const cli = process.env.ESPHOME_BIN || 'esphome'
  const project = join(storage, 'project')
  const artifacts = join(storage, 'artifacts')
  mkdirSync(project, { recursive: true, mode: 0o700 })
  mkdirSync(artifacts, { recursive: true, mode: 0o700 })
  for (const name of ['assets', 'common.yaml', 'core', 'features', 'hardware', 'integrations', 'ui'])
    cpSync(join(root, name), join(project, name), { recursive: true })
  copyFileSync(join(process.env.HOMEPANEL_CONFIG || root, 'secrets.yaml'), join(project, 'secrets.yaml'))
  writeFileSync(join(project, 'panel.yaml'), job.yaml, { mode: 0o600 })
  report('Validando con ESPHome')
  console.log('Ejecutando ESPHome', cli, 'config panel.yaml')
  await run(cli, project, report, 'config')
  if (job.action === 'validate') return
  report('Compilando')
  await run(cli, project, report, 'compile')
  const ota = job.action === 'publish'
  const file = ota ? 'firmware.ota.bin' : 'firmware.factory.bin'
  const dest = join(artifacts, job.id + '.bin')
  copyFileSync(join(project, '.esphome/build', job.device, 'build', file), dest + '.tmp')
  renameSync(dest + '.tmp', dest)
  if (!ota) return
  const ip = process.env.PANEL_IP
  if (ip && !isIP(ip)) throw Error('Revisa PANEL_IP')
  const host = ip || job.device + '.local'
  report('Instalando por OTA')
  await run(cli, project, report, 'upload', '--device', host)
  report('Esperando al puerto 6053')
  await reconnect(host, report)
}
