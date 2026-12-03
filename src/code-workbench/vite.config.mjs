import { defineConfig } from 'vite'

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  worker: { format: 'es' },
  build: {
    target: 'esnext',
    outDir: '../renderer/public/code-workbench',
    emptyOutDir: true,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 12_000
  }
})
