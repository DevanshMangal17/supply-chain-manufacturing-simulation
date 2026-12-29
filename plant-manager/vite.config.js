import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
// One self-contained index.html, so the build also runs from disk without a server.
export default defineConfig({ plugins: [react(), tailwindcss(), viteSingleFile()], base: './', build: { assetsInlineLimit: 1e8, chunkSizeWarningLimit: 3000 } })
