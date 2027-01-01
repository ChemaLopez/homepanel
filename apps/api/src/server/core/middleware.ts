import type { MiddlewareHandler } from 'astro'
import { errorResponse } from './http.ts'

/** Protege también las descargas privadas cuando se entra mediante un túnel SSH. */
export const onRequest: MiddlewareHandler = async (context, next) => {
  const { request } = context
  const host = request.headers.get('host')
  const origin = request.headers.get('origin')
  const post = ['PUT', 'POST'].includes(request.method)
  if (
    host !== '127.0.0.1:' + (process.env.PORT || '4173') ||
    ((origin || post) && origin !== 'http://' + host) ||
    (post && request.headers.get('content-type') !== 'application/json') ||
    !['GET', 'POST', 'PUT', 'HEAD'].includes(request.method)
  )
    return Response.json({ error: 'Origen no permitido' }, { status: 403 })

  let response: Response
  try {
    response = await next()
  } catch (error) {
    response = context.routePattern.startsWith('/api/')
      ? errorResponse(error, context)
      : Response.json({ error: 'Petición inválida' }, { status: error instanceof RangeError ? 413 : 400 })
  }
  response.headers.set('Cache-Control', 'no-store, no-transform')
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  return response
}
