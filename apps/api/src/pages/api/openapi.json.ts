import { endpoint, json } from '../../server/core/http.ts'
import { openapi } from '../../server/core/openapi.ts'

export const GET = endpoint(() => json(openapi))
