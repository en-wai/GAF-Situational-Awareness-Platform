import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true, // listen on all interfaces so Docker's port mapping can reach it
    port: 5173,
    watch: {
      // Docker Desktop on Windows doesn't forward filesystem change events
      // into the container for bind-mounted volumes, so chokidar's default
      // watcher never fires — poll instead, or every edit needs a manual
      // container restart to be picked up.
      usePolling: true,
    },
  },
})
