import { endpoint, json } from '../../../server/core/http.ts'
import { runtime } from '../../../server/core/runtime.ts'

export const GET = endpoint(() => json(runtime().db.designs()))
