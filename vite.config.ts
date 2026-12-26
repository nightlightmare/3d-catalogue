import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// CATALOGUE: another folder in the place of catalogue/, for the browser tests with made-up entries.
const catalogue = resolve(process.env['CATALOGUE'] ?? 'catalogue')

export default defineConfig({ base: './', plugins: [react()], resolve: { alias: { '@catalogue': catalogue } }, build: { target: 'es2023', chunkSizeWarningLimit: 900 } })
