import { readFileSync, existsSync } from 'node:fs'
import { z } from 'zod'
import { parse } from 'yaml'

const settingsSchema = z.object({
  device_name: z.string(),
  friendly_name: z.string(),
  timezone: z.string(),
  screen_timeout: z.string(),
})

/** Sustituciones de ESPHome. */
export type Settings = z.infer<typeof settingsSchema>

/** Valida el YAML local antes de usar sus valores en el generador. */
export function readSettings(path: string): Settings {
  if (!existsSync(path)) throw Error('Ejecuta primero npm run setup')
  const result = settingsSchema.safeParse(parse(readFileSync(path, 'utf8')))
  if (!result.success) throw Error('Revisa los ajustes del panel en settings.yaml')
  return result.data
}
