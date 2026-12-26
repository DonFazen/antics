// Adds the file extensions strict Node module resolution needs to the generated type files.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = join(dirname(fileURLToPath(import.meta.url)), '../dist')

for (const file of readdirSync(dist, { recursive: true, encoding: 'utf8' })) {
  if (!file.endsWith('.d.ts')) continue
  const path = join(dist, file)
  const src = readFileSync(path, 'utf8')
  const out = src.replace(/(from |import\()(['"])(\.{1,2}\/[^'"]+)\2/g, (all, lead, q, to) => {
    if (/\.m?js$/.test(to)) return all
    const base = join(dirname(path), to)
    if (existsSync(`${base}.d.ts`)) return `${lead}${q}${to}.js${q}`
    if (existsSync(join(base, 'index.d.ts'))) return `${lead}${q}${to}/index.js${q}`
    throw new Error(`${file}: cannot resolve ${to}`)
  })
  if (out !== src) writeFileSync(path, out)
}
