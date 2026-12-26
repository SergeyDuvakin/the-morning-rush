import { defineConfig } from 'vite'
import { resolve } from 'node:path'
export default defineConfig({
  root: 'web',
  base: './',
  server: { fs: { allow: [resolve('web'), resolve('node_modules')] } },
  build: { outDir: '../dist', emptyOutDir: true, assetsInlineLimit: 0, target: 'es2022' }
})
