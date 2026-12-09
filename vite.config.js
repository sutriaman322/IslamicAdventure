import { defineConfig } from 'vite'

// Base path beda per host:
//   GitHub Pages project site -> /IslamicAdventure/
//   Vercel / Netlify / lokal  -> /
// Diatur lewat env VITE_BASE; tanpa itu default '/'.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
})
