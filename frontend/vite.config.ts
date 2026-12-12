import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// U razvoju Vite prosledjuje /api i /socket.io Engine-u (isto kao nginx u Docker-u),
// pa frontend uvek zove relativne adrese i nema CORS problema.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
      '/socket.io': { target: 'http://localhost:5000', ws: true },
    },
  },
})