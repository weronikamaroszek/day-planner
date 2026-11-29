// This file runs in Node.js (not the browser), so it uses Node's types, e.g. for `process`.
/// <reference types="node" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // Extra host names allowed to open the dev server, e.g. from a phone on a private network.
    allowedHosts: process.env.DEV_ALLOWED_HOSTS?.split(',') ?? [],
    proxy: { '/api': 'http://127.0.0.1:8080' },
  },
})
