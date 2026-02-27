import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react()
  ],
  define: {
    // iTwin.js core packages rely on process.env being defined
    "process.env": {},
  },
  resolve: {
    alias: [
      // iTwin packages often use legacy ~ prefix for scss imports
      { find: /^~(?=@itwin)/, replacement: "" },
    ],
  },
  server: {
    port: 3000,
    https: false,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  },
  optimizeDeps: {
    // Exclude heavy iTwin packages from pre-bundling as they handle their own workers
    exclude: ['@itwin/core-frontend', '@itwin/core-common']
  },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 2000,
    outDir: 'dist'
  }
})
