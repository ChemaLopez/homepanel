import { ZodError } from 'zod'
import type { PanelDocument } from '@homepanel/schema'
export type Revision = { revision: number; document: PanelDocument }
export async function api<T>(path: string, body?: unknown, method = 'POST'): Promise<T> {
  const response = await fetch(
    '/api/' + path,
    body === undefined
      ? {}
      : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
  )
  const data = await response.json()
  if (!response.ok) throw Error(data.error || 'Error del servidor')
  return data
}

export function openJobEvents(jobId: string): EventSource {
  return new EventSource('/api/jobs/' + jobId + '/events')
}

export const note = (e: unknown) =>
  e instanceof ZodError
    ? 'Revisa el diseño y sus enlaces'
    : e instanceof Error
      ? e.message
      : 'Operación interrumpida'
