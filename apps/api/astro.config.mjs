import { defineConfig } from 'astro/config'
import node from '@astrojs/node'
import { existsSync } from 'node:fs'

if (process.argv.includes('dev') && existsSync('../../.env')) process.loadEnvFile('../../.env')

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: { host: '127.0.0.1', port: 4173 },
  build: { inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
})
