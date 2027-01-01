import { endpoint, json } from '../../../server/core/http.ts'
import { homeAssistantRuntime } from '../../../server/core/runtime.ts'

export const GET = endpoint(() => {
  return json(homeAssistantRuntime().ha.read() ?? null)
})
