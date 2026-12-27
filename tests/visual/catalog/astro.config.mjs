import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url))

// La compilación solo descubre la ruta del catálogo. No importa middleware ni API de Studio.
export default defineConfig({
  root: path('./site/'),
  srcDir: path('./site/src/'),
  outDir: path('./dist/'),
  cacheDir: path('./cache/'),
  publicDir: path('../../../apps/api/public/'),
  output: 'static',
  integrations: [react()],
  vite: { envDir: path('./site/'), server: { strictPort: true } },
  devToolbar: { enabled: false },
})
