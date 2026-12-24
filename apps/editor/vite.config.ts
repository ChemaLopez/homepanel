import { defineConfig } from 'vite'
export default defineConfig({
  publicDir: '../../packages/design-system/dist',
  resolve: { dedupe: ['react', 'react-dom'] },
  build: {
    rolldownOptions: {
      input: 'src/main.tsx',
      output: { entryFileNames: 'editor.js', assetFileNames: '[name][extname]' },
    },
  },
})
