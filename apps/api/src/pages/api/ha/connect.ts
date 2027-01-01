import { endpoint, json } from '../../../server/core/http.ts'
import { homeAssistantRuntime } from '../../../server/core/runtime.ts'
import { input } from '../../../server/core/input.ts'
import { HomeAssistantConnectionError } from '../../../server/home-assistant/connection.ts'
import { InvalidInput } from '../../../server/core/errors.ts'

export const POST = endpoint(async ({ request }) => {
  const { ha, credentials } = homeAssistantRuntime()
  const body = await input(request)
  try {
    return json(await ha.connect(credentials.resolve(body)))
  } catch (cause) {
    if (cause instanceof HomeAssistantConnectionError)
      throw new InvalidInput('Comprueba la conexión y los permisos de Home Assistant')
    throw cause
  }
})
