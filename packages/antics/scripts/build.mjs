// Bundles the library to dist/ as tree-shakeable ESM with one entry per component.
import { build } from 'esbuild'
import { rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { slugs } from './gen.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
rmSync(join(root, 'dist'), { recursive: true, force: true })

await build({
  absWorkingDir: root,
  entryPoints: ['src/index.ts', 'src/core/index.ts', ...slugs.map((s) => `src/components/${s}/index.tsx`)],
  outdir: 'dist',
  outbase: 'src',
  bundle: true,
  splitting: true,
  format: 'esm',
  target: 'es2022',
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime'],
  // every component uses hooks, so server-component frameworks must load it on the client
  banner: { js: '"use client";' },
  chunkNames: 'chunks/[name]-[hash]',
  logLevel: 'info',
})
