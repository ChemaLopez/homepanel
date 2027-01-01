import { endpoint, json, missing, readOnly } from '../../../../server/core/http.ts'
import { runtime } from '../../../../server/core/runtime.ts'
import { identifier } from '@homepanel/schema'

export const GET = endpoint(({ params }) => {
  const { db } = runtime()
  const id = params.id ?? ''
  if (!identifier.safeParse(id).success) return missing()
  return json(db.revisions(id))
})

export const POST = readOnly
