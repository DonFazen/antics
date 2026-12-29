import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

// Bundled first, so this also runs on Node versions that can't import TypeScript.
const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('../src/core/press.ts', import.meta.url))],
  bundle: true,
  format: 'esm',
  write: false,
})
const { isPrimaryPress } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('macOS Control-mousedown is not a primary press even without pointerType', (t) => {
  t.mock.getter(navigator, 'platform', () => 'MacIntel')
  assert.equal(isPrimaryPress({ button: 0, ctrlKey: true }), false)
  assert.equal(isPrimaryPress({ button: 0, ctrlKey: false }), true)
  assert.equal(isPrimaryPress({ button: 2, ctrlKey: false }), false)
})

test('Control-mousedown remains a primary press outside macOS', (t) => {
  t.mock.getter(navigator, 'platform', () => 'Win32')
  assert.equal(isPrimaryPress({ button: 0, ctrlKey: true }), true)
})

test('explicit touch and pen pointer types retain their existing behavior on macOS', (t) => {
  t.mock.getter(navigator, 'platform', () => 'MacIntel')
  for (const pointerType of ['touch', 'pen']) {
    assert.equal(isPrimaryPress({ button: 0, ctrlKey: true, pointerType }), true)
    assert.equal(isPrimaryPress({ button: 2, ctrlKey: false, pointerType }), false)
  }
  assert.equal(isPrimaryPress({ button: 0, ctrlKey: true, pointerType: 'mouse' }), false)
})
