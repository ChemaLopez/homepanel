import type { APIRoute, APIContext } from 'astro'
import { ZodError } from 'zod'
import { InvalidInput, PayloadTooLarge } from './errors.ts'

export const json = Response.json.bind(Response)
export const missing = () => json({ error: 'Recurso desconocido' }, { status: 404 })
export const readOnly = () => json({ error: 'Método no permitido' }, {
  status: 405, headers: { Allow: 'GET, HEAD' },
})

/** Esta conversión se aplica al validar datos recibidos, nunca al leer una revisión guardada. */
export function validateInput<T>(parse: () => T): T {
  try {
    return parse()
  } catch (error) {
    if (error instanceof ZodError) throw new InvalidInput(error.issues[0]?.message ?? 'Petición inválida')
    throw error
  }
}

export function errorResponse(cause: unknown, context: APIContext) {
  if (cause instanceof InvalidInput) return json({ error: cause.message }, { status: 400 })
  if (cause instanceof PayloadTooLarge) return json({ error: 'Petición demasiado grande' }, { status: 413 })
  // La plantilla de ruta evita registrar parámetros, URL, credenciales o mensajes del sistema.
  console.error('API_INTERNAL_ERROR', context.request.method, context.routePattern)
  return json({ error: 'Error interno del servidor' }, { status: 500 })
}

export function endpoint(handler: APIRoute): APIRoute {
  return async (context) => {
    try {
      return await handler(context)
    } catch (cause) {
      return errorResponse(cause, context)
    }
  }
}
