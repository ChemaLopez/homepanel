import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { run, reconnect } from './esphome.ts'

import type { Report } from '../../domain/api.ts'

export function installer(firmware: string, esphome: string) {
  return async function deploy(device: string, candidate: string, report: Report) {
    report('Validando con ESPHome…')
    await run(esphome, firmware, report, 'config')
    report('Compilando el firmware…')
    await run(esphome, firmware, report, 'compile')
    const name = device + '.local'
    copyFileSync(join(firmware, '.esphome/build', device, 'build/firmware.ota.bin'), candidate)
    report('Instalando por OTA en ' + name + '…')
    await run(esphome, firmware, report, 'upload', '--device', name)
    report('Esperando la reconexión…')
    await reconnect(name, report)
  }
}
