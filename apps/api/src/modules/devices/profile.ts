import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { readSettings } from '../generator/settings.ts'

/** Permite diseñar sin configuración privada y exige el perfil real para publicar. */
export function profile(root: string) {
  const file = resolve(root, process.env.HOMEPANEL_CONFIG || 'firmware', 'settings.yaml')
  const configured = existsSync(file)
  const settings = readSettings(configured ? file : resolve(root, 'firmware/settings.example.yaml'))
  return { settings, configured }
}
