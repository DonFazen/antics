import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

const at = (path) => fileURLToPath(new URL(path, import.meta.url))
// Through Vite, so this also runs on Node versions that can't import TypeScript.
const { previewPage } = (await runnerImport(at('../link-previews.ts'), { configFile: false })).module
const html = await readFile(at('../index.html'), 'utf8')

test('a component page has its own title and description, and is otherwise the same page', () => {
  const page = previewPage(html, 'Acorn Drop · antics', 'Acorns on a branch.')
  assert.equal(page.match(/Acorn Drop · antics/g).length, 3) // title, og:title, twitter:title
  assert.equal(page.match(/Acorns on a branch\./g).length, 3) // description, og:description, twitter:description
  const blank = (text) => text.replace(/(<title>)[^<]*/, '$1').replace(/((?:title|description)"\s+content=")[^"]*/g, '$1')
  assert.notEqual(page, html)
  assert.equal(blank(page), blank(html))
})

test('quotes, tags and $ in a description stay text', () => {
  const page = previewPage(html, 'A & B', 'Type "paper" for <b>$1</b> & $& more')
  assert.ok(page.includes('<title>A &amp; B</title>'))
  assert.ok(page.includes('property="og:description" content="Type &quot;paper&quot; for &lt;b&gt;$1&lt;/b&gt; &amp; $&amp; more"'))
})

test('the build stops when index.html loses one of the tags', () => {
  assert.throws(() => previewPage(html.replace('og:title', 'og:name'), 'A', 'B'), /og:title/)
})
