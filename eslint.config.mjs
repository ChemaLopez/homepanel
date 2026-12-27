import eslint from '@eslint/js'
import astro from 'eslint-plugin-astro'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

const nodeGlobals = Object.fromEntries(
  ['__dirname', '__filename', 'Buffer', 'Response', 'clearImmediate', 'clearInterval', 'clearTimeout', 'console', 'exports', 'global', 'module', 'process', 'require', 'setImmediate', 'setInterval', 'setTimeout', 'structuredClone', 'URL'].map((name) => [name, 'readonly']),
)
const browserGlobals = Object.fromEntries(
  ['CustomEvent', 'Document', 'DocumentFragment', 'HTMLElement', 'HTMLInputElement', 'HTMLSelectElement', 'HTMLSlotElement', 'KeyboardEvent', 'MouseEvent', 'Node', 'Response', 'URL', 'Window', 'console', 'document', 'fetch', 'location', 'navigator', 'setInterval', 'setTimeout', 'structuredClone', 'window'].map((name) => [name, 'readonly']),
)

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.astro/**',
      '**/coverage/**',
      '**/.cache/**',
      '**/cache/**',
      'apps/api/public/studio/renderer.js',
      'firmware/**',
    ],
  },
  {
    ...eslint.configs.recommended,
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { globals: nodeGlobals },
  },
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-this-alias': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
    },
  },
  {
    files: ['**/*.{jsx,tsx}'],
    ...react.configs.flat.recommended,
    ...react.configs.flat['jsx-runtime'],
    plugins: { 'react-hooks': reactHooks },
    settings: { react: { version: 'detect' } },
  },
  {
    files: ['**/*.{jsx,tsx,astro}'],
    languageOptions: { globals: browserGlobals },
  },
  {
    files: ['**/*.{jsx,tsx}'],
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,tsx,astro}'],
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-debugger': 'error',
    },
  },
)
