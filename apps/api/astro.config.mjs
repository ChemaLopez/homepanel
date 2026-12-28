import { defineConfig } from 'astro/config'
import node from '@astrojs/node'
import react from '@astrojs/react'
import { existsSync } from 'node:fs'

if (process.argv.includes('dev') && existsSync('../../.env')) process.loadEnvFile('../../.env')

export default defineConfig({
  publicDir: './static',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: { host: '127.0.0.1', port: Number(process.env.PORT || 4173) },
  build: { inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  integrations: [react()],
  security: {
    // Astro incluye los hashes del código de hidratación que genera para cada página.
    csp: {
      directives: ["default-src 'self'", "worker-src 'self' blob:", "frame-ancestors 'none'"],
      scriptDirective: {
        resources: ["'self'", "'wasm-unsafe-eval'"],
      },
      styleDirective: {
        resources: ["'self'", { kind: 'attribute', resource: "'unsafe-inline'" }],
      },
    },
  },
})
