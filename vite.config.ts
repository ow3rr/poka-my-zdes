import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: '/poka-my-zdes/',
  plugins: [react(), tailwindcss()],
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  build: {
    license: { fileName: 'licenses/dependencies.md' },
    assetsInlineLimit: 0,
    target: ['chrome104', 'safari16.4', 'firefox115'],
    cssCodeSplit: false,
  },
})
