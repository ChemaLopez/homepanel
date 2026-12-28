import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import node from '@astrojs/node'

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url))

// El servidor aislado renderiza las rutas del catálogo con datos ficticios.
export default defineConfig({
  root: path('./site/'),
  srcDir: path('./site/src/'),
  outDir: path('./dist/'),
  cacheDir: path('./cache/'),
  publicDir: path('../../../apps/api/public/'),
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [react()],
  vite: { envDir: path('./site/'), server: { strictPort: true } },
  devToolbar: { enabled: false },
})
