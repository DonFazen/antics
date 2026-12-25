import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const lib = fileURLToPath(new URL('../../packages/antics/src', import.meta.url))

// The site runs straight off the library source, so a new component shows up
// as soon as its folder exists.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^antics$/, replacement: `${lib}/index.ts` },
      { find: /^antics\/core$/, replacement: `${lib}/core/index.ts` },
      { find: /^antics\/(.+)$/, replacement: `${lib}/components/$1/index.tsx` },
    ],
  },
  server: { fs: { allow: ['../..'] } },
})
