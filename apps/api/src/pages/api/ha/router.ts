import { endpoint, json } from '../../../server/core/http.ts'
import { homeAssistantRuntime } from '../../../server/core/runtime.ts'

export const GET = endpoint(() => {
  const { ha, credentials } = homeAssistantRuntime()
  return json(ha.readRouter(() => credentials.info.hasToken ? credentials.resolve({}) : undefined))
})
