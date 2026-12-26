import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const lib = fileURLToPath(new URL('../../packages/antics/src', import.meta.url))

/** Demos import their component as usual; on the site that import can also be steered by the Customise panel. */
const tweakableDemos = {
  name: 'tweakable-demos',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    if (!/\/components\/[^/]+\/demo\.tsx$/.test(id.split('?')[0])) return
    let name = ''
    const out = code.replace(/import \{ (\w+)(.*?) \} from '\.\/index'/, (_, n: string, rest: string) => {
      name = n
      return `import { ${n} as ${n}Base${rest} } from './index'`
    })
    if (!name) return
    const tweak = JSON.stringify(fileURLToPath(new URL('./src/tweak.tsx', import.meta.url)))
    return { code: `${out}\nimport { tweakable } from ${tweak}\nconst ${name} = tweakable(${name}Base)\n`, map: null }
  },
}

// The site runs straight off the library source, so a new component shows up
// as soon as its folder exists.
export default defineConfig({
  plugins: [tweakableDemos, react()],
  resolve: {
    alias: [
      { find: /^antics-ui$/, replacement: `${lib}/index.ts` },
      { find: /^antics-ui\/core$/, replacement: `${lib}/core/index.ts` },
      { find: /^antics-ui\/(.+)$/, replacement: `${lib}/components/$1/index.tsx` },
    ],
  },
  server: { fs: { allow: ['../..'] } },
})
