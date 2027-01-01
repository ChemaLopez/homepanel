import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { repository } from '../database/repository.ts'
import { profile } from '../devices/profile.ts'
import { connection } from '../home-assistant/connection.ts'
import { session } from '../home-assistant/session.ts'
import { queue } from '../publishing/queue.ts'

function initialize() {
  const root = existsSync('firmware/common.yaml') ? process.cwd() : resolve('../..')
  const storage = resolve(root, process.env.HOMEPANEL_DATA || '.homepanel')
  mkdirSync(storage, { recursive: true, mode: 0o700 })
  const { settings, configured } = profile(root)
  const db = repository(join(storage, 'homepanel.sqlite'), settings.device_name)
  const enqueue = queue(
    db,
    settings,
    process.env.WORKER_URL || 'http://127.0.0.1:8081',
    process.env.WORKER_TOKEN || '',
  )
  const previous = resolve(root, 'configurator/private/panel.config.json')
  const archived = resolve(storage, 'legacy/private/panel.config.json')
  const draft = process.env.LEGACY_DRAFT
    ? resolve(root, process.env.LEGACY_DRAFT)
    : existsSync(archived)
      ? archived
      : previous
  if (!db.read('homepanel') && existsSync(draft))
    db.save(JSON.parse(readFileSync(draft, 'utf8')), 'homepanel')

  return { db, enqueue, storage, configured, settings }
}

function initializeHomeAssistant() {
  return { ha: session(), credentials: connection(process.env) }
}

let homeAssistantInstance: ReturnType<typeof initializeHomeAssistant> | undefined
/** Las lecturas de Home Assistant no necesitan abrir el almacén de diseños. */
export function homeAssistantRuntime() {
  return (homeAssistantInstance ??= initializeHomeAssistant())
}

let instance: ReturnType<typeof initialize> | undefined
/** Abre los archivos privados solo al recibir una petición del servidor local. */
export function runtime() {
  return (instance ??= initialize())
}

export function referenceRevision() {
  return Number(process.env.PANEL_REFERENCE_REVISION ?? 2)
}
