import { defineConfig } from 'vite'

// Minimal Vite config (no react plugin) to avoid missing dependency issues
export default defineConfig({
  server: {
    host: true,
    port: 5173,
  },
})
