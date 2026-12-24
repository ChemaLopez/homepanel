import { z } from 'zod'
import type { Device } from './domain/device.ts'
import { layout } from './layout.ts'

export const definitions = {
  text: ['Texto', ''],
  icon: ['Icono', ''],
  clock: ['Reloj', ''],
  navigation: ['Navegación', ''],
  room: ['Habitación', ''],
  todo: ['Tareas', 'todo'],
  'light-card': ['Luz', 'light'],
  switch: ['Interruptor', 'switch'],
  strip: ['Regleta', 'switch'],
  temperature: ['Temperatura', 'sensor'],
  humidity: ['Humedad', 'sensor'],
  sensor: ['Sensor', 'sensor'],
  binary_sensor: ['Sensor binario', 'binary_sensor'],
  climate: ['Climatización', 'climate'],
  cover: ['Persiana', 'cover'],
  fan: ['Ventilador', 'fan'],
  valve: ['Válvula', 'valve'],
  printer: ['Impresora', '*'],
  router: ['Router', '*'],
  vacuum: ['Robot aspirador', 'vacuum'],
  device: ['Dispositivo compuesto', '*'],
} as const
export type Kind = keyof typeof definitions
export const identifier = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/)
export const binding = z.object({
  entityId: z
    .string()
    .regex(/^(light|sensor|binary_sensor|switch|cover|fan|valve|climate|vacuum|todo)\.[a-z0-9_]+$/),
  attribute: z.enum(['current_temperature', 'current_humidity', 'brightness']).optional(),
})
export const variants = ['classic', 'minimal', 'control'] as const
export const roomIcons = ['living', 'kitchen', 'bed', 'terrace'] as const
export const component = z.object({
  id: identifier,
  version: z.literal(1),
  type: z.enum(Object.keys(definitions) as [Kind, ...Kind[]]),
  layout,
  bindings: z.record(z.string().regex(/^[a-z][a-z_]*$/), binding).default({}),
  properties: z
    .object({
      variant: z
        .enum(variants)
        .optional()
        .transform(() => 'minimal' as const),
      roomIcon: z.enum(roomIcons).optional(),
      title: z.string().max(96).default(''),
      accentColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/)
        .default('#61E5CB'),
      showBrightness: z.boolean().default(true),
      target: z.string().max(128).optional(),
      icon: z.enum(['☼', '⌂', '♦', '●', '≈', '↕', '◊', '◐']).default('⌂'),
    })
    .default({
      variant: 'minimal',
      title: '',
      accentColor: '#61E5CB',
      showBrightness: true,
      icon: '⌂',
    }),
})
export type Component = z.infer<typeof component>
export const source = (c: Component) => Object.values(c.bindings)[0]

/** Cuando falta la clase de dispositivo, una unidad conocida permite elegir la lectura. */
export function compatible(kind: Kind, entity: Device) {
  if (kind === 'printer' || kind === 'router') return entity.profile === kind
  const domain = definitions[kind][1]
  if (domain !== '*' && domain !== entity.domain) return false
  if (kind === 'temperature' || kind === 'humidity') {
    if (entity.kind) return entity.kind === kind
    if (entity.unit)
      return kind === 'humidity'
        ? entity.unit === '%'
        : ['°C', '°F', 'K', '°'].includes(entity.unit)
  }
  return true
}
