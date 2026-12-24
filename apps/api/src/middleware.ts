import type { MiddlewareHandler } from 'astro'

/** Protege también las descargas privadas cuando se entra mediante un túnel SSH. */
export const onRequest: MiddlewareHandler = async ({ request }, next) => {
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
    response = Response.json(
      { error: 'Petición inválida' },
      { status: error instanceof RangeError ? 413 : 400 },
    )
  }
  response.headers.set('Cache-Control', 'no-store, no-transform')
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  const styles = "; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:"
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; frame-ancestors 'none'" + styles,
  )
  return response
}
