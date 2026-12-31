// Apps that show a preview of a link read the page's HTML and do not run its JavaScript. So each component
// gets its own copy of index.html, with its name and description in the head. Vercel serves a file that
// exists before it applies the rewrite in vercel.json, and the site then opens as usual.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runnerImport, type Plugin } from 'vite'

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** index.html with this title and description in place of the site's own. */
export function previewPage(html: string, title: string, description: string): string {
  const put = (pattern: RegExp, text: string) => {
    if (!pattern.test(html)) throw new Error(`link previews: index.html has nothing that matches ${pattern}`)
    html = html.replace(pattern, (_, before: string, after: string) => before + escape(text) + after)
  }
  put(/(<title>)[^<]*(<\/title>)/, title)
  put(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, title)
  put(/(<meta\s+name="twitter:title"\s+content=")[^"]*(")/, title)
  put(/(<meta\s+name="description"\s+content=")[^"]*(")/, description)
  put(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, description)
  put(/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/, description)
  return html
}

export const linkPreviews: Plugin = {
  name: 'link-previews',
  apply: 'build',
  async writeBundle({ dir }) {
    const file = fileURLToPath(new URL('./src/metas.ts', import.meta.url))
    const { METAS } = (await runnerImport<{ METAS: { slug: string; title: string; description: string }[] }>(file)).module
    const html = await readFile(join(dir!, 'index.html'), 'utf8')
    await Promise.all(
      METAS.map(async ({ slug, title, description }) => {
        const folder = join(dir!, 'discover', slug)
        await mkdir(folder, { recursive: true })
        await writeFile(join(folder, 'index.html'), previewPage(html, `${title} · antics`, description))
      }),
    )
    console.log(`link previews: ${METAS.length} component pages`)
  },
}
