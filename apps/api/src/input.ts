export async function input(request: Request): Promise<unknown> {
  const reader = request.body?.getReader()
  const decoder = new TextDecoder()
  let raw = ''
  let bytes = 0
  while (reader) {
    const chunk = await reader.read()
    if (chunk.done) break
    bytes += chunk.value.length
    if (bytes > 2_000_000) {
      void reader.cancel()
      throw new RangeError('Petición demasiado grande')
    }
    raw += decoder.decode(chunk.value, { stream: true })
  }
  try {
    return JSON.parse(raw + decoder.decode())
  } catch {
    throw Error('JSON inválido')
  }
}
