import { endpoint, json, missing } from '../../../../server/core/http.ts'
import { runtime } from '../../../../server/core/runtime.ts'
import { work } from '@homepanel/schema'

export const GET = endpoint(({ params }) => {
  const id = work.shape.id.safeParse(params.id)
  if (!id.success) return missing()
  const job = runtime().db.job(id.data)
  return job ? json(job) : missing()
})
