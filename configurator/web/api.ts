import type { Catalog, PanelConfig } from '../domain/panel.ts'
import type { Credentials, ConfigResponse, SaveMode, Progress, Report } from '../domain/api.ts'

async function request(path: string, data?: Credentials | PanelConfig) {
  const response = await fetch(
    '/api/' + path,
    data && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
  )
  if (!response.ok) throw Error((await response.json()).error || 'Error del configurador')
  return response
}

export async function getConfig(): Promise<ConfigResponse> {
  return (await request('config')).json()
}
export async function discover(credentials: Credentials): Promise<Catalog> {
  return (await request('discover', credentials)).json()
}
export async function save(mode: SaveMode, config: PanelConfig, notify: Report) {
  const { body } = await request(mode, config)
  if (!body) throw Error('Sin respuesta del configurador')
  let buffer = ''
  let confirmed = false
  function report(line: string) {
    const event: Progress = JSON.parse(line)
    if ('error' in event) throw Error(event.error)
    if (event.kind === 'complete') confirmed = true
    if (event.message) notify(event.message, event.kind)
  }
  for await (const part of body.pipeThrough(new TextDecoderStream())) {
    const lines = (buffer + part).split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) if (line) report(line)
  }
  if (buffer) report(buffer)
  if (mode === 'deploy' && !confirmed)
    throw Error(
      'Se interrumpió el registro. Comprueba el estado del panel antes de repetir la actualización.',
    )
  return getConfig()
}
