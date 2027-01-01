import { endpoint } from '../../../../server/core/http.ts'
import { runtime } from '../../../../server/core/runtime.ts'
import { download } from '../../../../server/publishing/artifacts.ts'

export const GET = endpoint(({ params }) => {
  const { db, storage } = runtime()
  return download(db, storage, params.id ?? '', false)
})
