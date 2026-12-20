import { spawn } from 'node:child_process'
import { connect } from 'node:net'
import { setTimeout as wait } from 'node:timers/promises'

import type { Report } from '../../domain/api.ts'
import { forwardLog } from './log.ts'

export function run(
  esphome: string,
  firmware: string,
  report: Report,
  step: 'config' | 'compile' | 'upload',
  ...args: string[]
) {
  return new Promise<void>((ok, fail) => {
    const env = { ...process.env }
    delete env.HOME_ASSISTANT_API_KEY
    // --dashboard enables upload progress on a non-interactive pipe.
    const options = step === 'upload' ? ['--dashboard'] : []
    const proc = spawn(esphome, [...options, step, 'panel.yaml', ...args], {
      cwd: firmware,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const log = (line: string) => report(line, 'log')
    forwardLog(proc.stderr, log)
    if (step === 'config') proc.stdout.resume()
    else forwardLog(proc.stdout, log)
    proc.stderr.pipe(process.stderr, { end: false })
    proc.on('error', () => fail(Error('No se pudo ejecutar ESPHome en .venv')))
    proc.on('close', (code) =>
      code === 0 ? ok() : fail(Error('Falló esphome ' + step + '. Consulta la terminal.')),
    )
  })
}
export async function reconnect(name: string, report: Report) {
  await wait(5000)
  for (let i = 0; i < 30; i++) {
    report('Conectando a ' + name + ' · intento ' + (i + 1) + ' de 30', 'log')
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
