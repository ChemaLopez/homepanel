import { stripVTControlCharacters } from 'node:util'
import { createInterface } from 'node:readline'
import type { Readable } from 'node:stream'

/** Reduce los mensajes de compilación a cambios de porcentaje y diagnósticos. */
export function forwardLog(stream: Readable, emit: (message: string) => void): void {
  // ESPHome y Ninja usan retornos de carro para actualizar una misma línea.
  const lines = createInterface({ input: stream, crlfDelay: Infinity })
  let lastBuildPercent = -1
  lines.on('line', (raw) => {
    const line = stripVTControlCharacters(raw).trim()
    if (!line || /password|ssid|token|secret|api[_ -]?key|authorization|encryption[_ -]?key/i.test(line))
      return

    const upload = /^Uploading:\s*(?:\[.*?\]\s*)?(\d+)%/.exec(line)
    if (upload) return emit('Transferencia OTA · ' + upload[1] + ' %')

    const build = /^\[(\d+)\/(\d+)\]/.exec(line)
    if (build) {
      const percent = Math.floor((Number(build[1]) * 100) / Number(build[2]))
      if (percent !== lastBuildPercent) {
        lastBuildPercent = percent
        emit('Compilación · ' + build[1] + ' de ' + build[2] + ' pasos')
      }
      return
    }

    // Solo se muestran diagnósticos para evitar exponer la configuración expandida.
    if (
      /^(INFO |WARNING |ERROR |CRITICAL |RAM:|Flash:|CMake Error|ninja: error:)|: (?:fatal )?error: /i.test(
        line,
      )
    )
      emit(line.slice(0, 500))
  })
}
