import { spawn } from 'node:child_process'
import { connect } from 'node:net'
import { setTimeout as wait } from 'node:timers/promises'

import { forwardLog } from './log.ts'

/** Ejecuta el CLI sin shell y filtra la salida antes de comunicar el progreso. */
export function run(
  esphome: string,
  firmware: string,
  report: (message: string) => void,
  step: 'config' | 'compile' | 'upload',
  ...args: string[]
): Promise<void> {
  return new Promise<void>((ok, fail) => {
    const env = { ...process.env }
    delete env.HOME_ASSISTANT_API_KEY
    delete env.WORKER_TOKEN
    // El modo dashboard publica el progreso incluso sin una terminal interactiva.
    const options = step === 'upload' ? ['--dashboard'] : []
    const proc = spawn(esphome, [...options, step, 'panel.yaml', ...args], {
      cwd: firmware,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const log = (line: string) => report(line)
    forwardLog(proc.stderr, log)
    if (step === 'config') proc.stdout.resume()
    else forwardLog(proc.stdout, log)
    proc.on('error', (error) =>{
      console.error('Error al ejecutar ESPHome', error)
     return fail(Error('No se pudo ejecutar ESPHome · revisa ESPHOME_BIN'))
    } )
    proc.on('close', (code) =>
      code === 0 ? ok() : fail(Error('Falló esphome ' + step + '. Revisa el registro de progreso.')),
    )
  })
}
/** Espera al puerto de la API nativa tras el reinicio del panel. */
export async function reconnect(name: string, report: (message: string) => void): Promise<void> {
  await wait(5000)
  for (let i = 0; i < 30; i++) {
    report('Conectando a ' + name + ' · intento ' + (i + 1) + ' de 30')
    const online = await new Promise((resolve) => {
      const socket = connect({ host: name, port: 6053, timeout: 1500 })
      socket.once('connect', () => {
        socket.destroy()
        resolve(true)
      })
      socket.once('timeout', () => socket.destroy())
      socket.once('error', () => socket.destroy())
      socket.once('close', () => resolve(false))
    })
    if (online) return
    await wait(1500)
  }
  throw Error('OTA enviada. No se pudo confirmar la reconexión al puerto 6053.')
}
