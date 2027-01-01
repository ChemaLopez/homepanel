import { endpoint, json } from '../../server/core/http.ts'
import { definitions } from '@homepanel/schema'

export const GET = endpoint(() => json(definitions))
