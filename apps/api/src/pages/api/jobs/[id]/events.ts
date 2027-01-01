import { endpoint, missing } from '../../../../server/core/http.ts'
import { runtime } from '../../../../server/core/runtime.ts'
import { stream } from '../../../../server/publishing/queue.ts'
import { work } from '@homepanel/schema'

export const GET = endpoint(({ params, request }) => {
  const id = work.shape.id.safeParse(params.id)
  if (!id.success) return missing()
  const { db } = runtime()
  if (!db.job(id.data)) return missing()
  return stream(db, id.data, Number(request.headers.get('Last-Event-ID')) || 0)
})
