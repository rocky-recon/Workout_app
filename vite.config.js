import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { SUPABASE } from './src/lib/journal.js'

// Content-Security-Policy for the production build. The app loads only its own files:
// no inline scripts, no third-party scripts, fonts or trackers. The only network calls go to
// the journal's Supabase project.
// Added to the built HTML only, because the dev server needs inline scripts for hot reload.
// When the map is added later, its tile/routing hosts get listed here explicitly.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  `connect-src 'self' ${SUPABASE.url}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

const securityHeaders = {
  name: 'slo-drip-security-meta',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
    { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head' },
  ],
}

// https://vite.dev/config/
export default defineConfig({
  // Relative asset paths, so the build works at rocky-recon.github.io/Workout_app/.
  base: './',
  plugins: [react(), securityHeaders],
  // No PostCSS plugins are used. An inline (empty) config stops Vite from searching
  // parent folders, where a stray empty package.json on the Desktop breaks the build.
  css: { postcss: {} },
})
