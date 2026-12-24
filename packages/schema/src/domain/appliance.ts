import type { BaseDevice } from './device.ts'

export const vacuumFeatures = {
  start: 8192,
  pause: 4,
  stop: 8,
  return_to_base: 16,
  set_fan_speed: 32,
}
export type VacuumAction = keyof typeof vacuumFeatures
export interface Vacuum extends BaseDevice {
  domain: 'vacuum'
  controls: VacuumAction[]
  features: number
  speeds: string[]
  fan_speed?: string | null | undefined
}
export function vacuumActions(mask: number, speeds: string[]) {
  return (Object.keys(vacuumFeatures) as VacuumAction[]).filter(
    (k) => mask & vacuumFeatures[k] && (k !== 'set_fan_speed' || speeds.length > 0),
  )
}

export type Profile = 'printer' | 'router' | 'vacuum'
export function isProfile(kind: string): kind is Profile {
  return kind === 'printer' || kind === 'router' || kind === 'vacuum'
}

// Los nombres traducidos y los identificadores de las integraciones pueden diferir.
export function normalized(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
}
export function metric(profile: Profile, text: string, domain: string, unit: string) {
  if (profile === 'printer') {
    if (/paper|papel/.test(text)) return 'paper'
    if (/error|problem|fault|fallo/.test(text)) return 'error'
    if (/page|pagina|sheet|hoja/.test(text))
      return /color/.test(text)
        ? 'color_pages'
        : /black|negro|mono/.test(text)
          ? 'black_pages'
          : 'pages'
    if (/low|baj[oa]|alert|warning|aviso|consum/.test(text)) return 'supplies'
    if (/black|negr[oa]|mono/.test(text)) return 'black'
    if (/color|colour|tricolor/.test(text)) return 'color'
    if (/online|connect|conex|conect/.test(text) || domain === 'binary_sensor') return 'online'
    if (/status|estado|printer|impresora|deskjet|officejet|envy|laserjet/.test(text) && !unit)
      return 'printing'
  }
  if (profile === 'router') {
    const rate = /\/s|ps/i.test(unit) || /speed|velocidad|rate|tasa/.test(text)
    if (/download|descarga|bajada|received|recibid|entrada|downstream|\brx\b/.test(text))
      return rate ? 'down' : 'received'
    if (/upload|subida|enviad|sent|salida|upstream|\btx\b/.test(text)) return rate ? 'up' : 'sent'
    if (/connect|conect|wan|internet|conex/.test(text)) return 'wan'
  }
  if (profile === 'vacuum') {
    if (domain === 'vacuum') return 'activity'
    if (/battery|bateria/.test(text)) return 'battery'
    if (/filter|filtro/.test(text)) return 'filter'
    if (/side brush|cepillo lateral/.test(text)) return 'side_brush'
    if (/brush|cepillo/.test(text)) return 'brush'
    if (/charg|carga/.test(text)) return 'charging'
    if (/error|fault/.test(text)) return 'error'
    if (/area|superficie/.test(text)) return 'area'
    if (/duration|duracion|tiempo|cleaning time/.test(text)) return 'duration'
  }
  return ''
}
