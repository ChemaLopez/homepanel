import { endpoint, json, missing, validateInput } from '../../../../server/core/http.ts'
import { runtime } from '../../../../server/core/runtime.ts'
import { identifier } from '@homepanel/schema'
import { input } from '../../../../server/core/input.ts'
import { DesignIdMismatch } from '../../../../server/database/repository.ts'
import { InvalidInput } from '../../../../server/core/errors.ts'

export const GET = endpoint(({ params, url }) => {
  const { db } = runtime()
  const id = params.id ?? ''
  if (!identifier.safeParse(id).success) return missing()
  return json(db.read(id, Number(url.searchParams.get('revision')) || undefined) ?? null)
})

export const PUT = endpoint(async ({ params, request }) => {
  const { db } = runtime()
  const id = params.id ?? ''
  if (!identifier.safeParse(id).success) return missing()
  const body = await input(request)
  try {
    return json(validateInput(() => db.save(body, id)))
  } catch (cause) {
    if (cause instanceof DesignIdMismatch) throw new InvalidInput(cause.message)
    throw cause
  }
})
