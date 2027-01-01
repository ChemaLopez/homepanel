import { endpoint, json } from '../../server/core/http.ts'

export const GET = endpoint(() => json({ ok: true }))
