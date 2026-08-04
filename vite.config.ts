import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Custom domain (ai-agents-panel.connectlabs.tech) sirve desde la raíz.
// Si en algún momento se sirve desde github.io/<repo>/, cambiar base a '/it-ai-agents-panel/'.
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
})
