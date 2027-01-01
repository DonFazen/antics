import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

/** Loads `useGrab` from a component, with hooks that run straight away. `start` turns it on and returns the cleanup. */
async function load(slug) {
  const { outputFiles } = await build({
    absWorkingDir: root,
    entryPoints: [`src/components/${slug}/index.tsx`],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    jsx: 'automatic',
    write: false,
    plugins: [{
      name: 'use-grab',
      setup(plugin) {
        plugin.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'test' }))
        plugin.onLoad({ filter: /.*/, namespace: 'test' }, () => ({
          contents: `
            exports.useRef = (current) => ({ current })
            exports.useEffect = (run) => { exports.cleanup = run() }
            exports.createContext = () => ({})
            globalThis.stubReact = exports
          `,
        }))
        plugin.onLoad({ filter: /components[\\/][^\\/]+[\\/]index\.tsx$/ }, async ({ path }) => ({
          contents: `${await readFile(path, 'utf8')}\nexport { useGrab }`,
          loader: 'tsx',
        }))
      },
    }],
  })
  const module = { exports: {} }
  new Function('module', 'exports', 'require', outputFiles[0].text)(module, module.exports, createRequire(import.meta.url))
  const { useGrab } = module.exports
  return (canvas, hit) => {
    useGrab({ current: canvas }, hit, true)
    return globalThis.stubReact.cleanup
  }
}

const SLUGS = [
  'bead-strand-toss', 'candy-heart-chips', 'cupid-arrow-link', 'egg-roll-slope', 'fanous-lantern-hang',
  'ornament-hang-badges', 'paper-chain-countdown', 'sufganiyah-jam-fill', 'tape-measure-snapback', 'vase-bouquet-builder',
]

for (const slug of SLUGS) {
  test(`${slug} leaves the page's cursor alone, except over its own toy`, async (t) => {
    const names = ['window', 'document', 'addEventListener', 'removeEventListener']
    const before = names.map((name) => Object.getOwnPropertyDescriptor(globalThis, name))
    t.after(() => names.forEach((name, i) => (before[i] ? Object.defineProperty(globalThis, name, before[i]) : delete globalThis[name])))
    const events = new EventTarget()
    const style = { cursor: '' }
    const define = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
    define('addEventListener', events.addEventListener.bind(events))
    define('removeEventListener', events.removeEventListener.bind(events))
    define('window', globalThis)
    define('document', { documentElement: { style } })

    const start = await load(slug)
    const canvas = { getBoundingClientRect: () => ({ left: 100, top: 0 }) }
    const stop = start(canvas, (x) => x > 0 && x < 50)
    const move = (clientX) => events.dispatchEvent(Object.assign(new Event('mousemove'), { clientX, clientY: 10 }))

    style.cursor = 'wait' // the page sets its own
    move(10)
    move(20)
    assert.equal(style.cursor, 'wait', 'the mouse is somewhere else')
    move(110)
    assert.equal(style.cursor, 'grab', 'over the toy')
    move(200)
    assert.equal(style.cursor, '', 'off it again')

    style.cursor = 'wait'
    move(300)
    stop()
    assert.equal(style.cursor, 'wait', 'removing the component while the mouse is somewhere else')

    const again = start(canvas, () => true)
    move(110)
    again()
    assert.equal(style.cursor, '', 'removing it while the mouse is over the toy')
  })
}
