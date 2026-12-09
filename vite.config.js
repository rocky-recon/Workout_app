import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // No PostCSS plugins are used. An inline (empty) config stops Vite from searching
  // parent folders, where a stray empty package.json on the Desktop breaks the build.
  css: { postcss: {} },
})
