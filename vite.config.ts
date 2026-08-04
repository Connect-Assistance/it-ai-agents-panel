import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// Custom domain (ai-agents-panel.connectlabs.tech) sirve desde la raíz.
// Si en algún momento se sirve desde github.io/<repo>/, cambiar base a '/it-ai-agents-panel/'.
export default defineConfig({
  plugins: [react()],
  base: '/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
})
