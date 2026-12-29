import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'esbuild'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

// The canvas reaches past the card by these amounts (`bleed`).
const TOP = 230
const SIDE = 70

test('the dandelions stay spread along the card when it changes width', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'antics-dandelion-'))
  try {
    const file = join(temp, 'render.cjs')
    const core = fileURLToPath(new URL('../src/core/index.ts', import.meta.url))
    await build({
      absWorkingDir: fileURLToPath(new URL('..', import.meta.url)),
      stdin: {
        contents: `
          import { renderToStaticMarkup } from 'react-dom/server'
          import { DandelionBlowSeeds } from './src/components/dandelion-blow-seeds/index.tsx'
          import { drawn } from '../../core'
          renderToStaticMarkup(<DandelionBlowSeeds />)
          export const draw = drawn.draw
        `,
        sourcefile: 'render.tsx',
        resolveDir: fileURLToPath(new URL('..', import.meta.url)),
        loader: 'tsx',
      },
      bundle: true,
      platform: 'node',
      format: 'cjs',
      target: 'node22',
      jsx: 'automatic',
      outfile: file,
      plugins: [{
        name: 'capture-draw',
        setup(plugin) {
          // Hands over the draw function, so frames can be drawn without a DOM.
          plugin.onResolve({ filter: /^\.\.\/\.\.\/core$/ }, () => ({ path: 'captured-core', namespace: 'test' }))
          plugin.onLoad({ filter: /.*/, namespace: 'test' }, () => ({
            contents: `
              export * from ${JSON.stringify(core)}
              export const drawn = {}
              export const useAnticCanvas = (draw) => {
                drawn.draw = draw
                return { ref: { current: null }, wake() {} }
              }
            `,
            resolveDir: fileURLToPath(new URL('../src/core', import.meta.url)),
            loader: 'ts',
          }))
        },
      }],
    })
    const { default: { draw } } = await import(pathToFileURL(file).href)

    /** Draws one frame and returns where each dandelion stands, 0 to 1 along the card. */
    const frame = (card) => {
      const roots = new Set()
      const ctx = new Proxy({}, {
        get: (_, key) => (x, y) => {
          if (key === 'moveTo' && y === TOP) roots.add(x)
        },
        set: () => true,
      })
      const pointer = { x: -1e4, y: -1e4, vx: 0, vy: 0, down: false, inside: false }
      draw({ ctx, w: card + SIDE * 2, h: 400, dt: 0.016, t: 0, pointer, reduced: false })
      return [...roots].map((x) => +((x - SIDE) / card).toFixed(3))
    }

    const spread = [0.3, 0.16, 0.44]
    assert.deepEqual(frame(330), spread)
    assert.deepEqual(frame(1000), spread)
    assert.deepEqual(frame(330), spread)
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
})
