import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), cloudflare()],
  // Korean fonts come in hundreds of small slices; keep them out of the CSS so only used ones download.
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 800 },
})
