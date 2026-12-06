import { defineConfig } from 'vite';

// Static single page: index.html + src/ -> dist/. Cloudflare serves dist/ (see wrangler.jsonc).
export default defineConfig({
  build: { assetsDir: 'assets', chunkSizeWarningLimit: 900 },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
