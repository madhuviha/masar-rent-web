import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// /api goes to the Masar Rent server (server/index.js) on port 8787
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
  preview: { proxy: { '/api': 'http://127.0.0.1:8787' } },
})
