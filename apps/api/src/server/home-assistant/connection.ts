import type { ConnectionInfo, Credentials } from '@homepanel/schema/domain/api.ts'

export class HomeAssistantConnectionError extends Error {}

function normalize(value: string): string | undefined {
  const url = URL.parse(value)
  if (
    !url ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    return undefined
  return url.href.replace(/\/+$/, '')
}

/** Vincula el token local a la URL de confianza sin exponerlo al navegador. */
export function connection(env: NodeJS.ProcessEnv): {
  info: ConnectionInfo
  resolve(input: unknown): Credentials
} {
  const url = normalize(env.HOME_ASSISTANT_URL || 'http://homeassistant.local:8123')
  if (!url) throw Error('Revisa la URL configurada de Home Assistant')
  const saved = env.HOME_ASSISTANT_API_KEY?.trim()
  const info: ConnectionInfo = { url, hasToken: !!saved }
  function resolve(input: unknown): Credentials {
    if (!input || typeof input !== 'object') throw new HomeAssistantConnectionError()
    const target =
      'url' in input && typeof input.url === 'string' && input.url.trim() ? normalize(input.url) : url
    if (!target) throw new HomeAssistantConnectionError()
    const manual = 'token' in input && typeof input.token === 'string' ? input.token.trim() : ''
    const token = manual || (target === url && saved)
    if (!token) throw new HomeAssistantConnectionError()
    return { url: target, token }
  }
  return { info, resolve }
}
