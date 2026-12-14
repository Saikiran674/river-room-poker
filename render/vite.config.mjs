import react from '@vitejs/plugin-react'
export default {
  plugins: [react()],
  publicDir: '../public',
  css: { postcss: { plugins: [] } },
  build: { outDir: '../dist/render', emptyOutDir: true },
}
