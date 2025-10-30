import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), nodePolyfills({
      protocolImports: true,
    }),
  ],
  resolve: {
    alias: {
      events: 'events', // ensure browser-safe alias
      util: 'util',
      stream: 'stream-browserify',
    },
  },
  optimizeDeps: {
    include: ['events', 'util', 'stream-browserify', 'simple-peer'],
  },
  server: {
    port: 3000,
    host: true
  },
  define: {
    global: 'globalThis', // Fix for "global is not defined"
    'process.env': {}     // Prevent process.env errors
  }
})