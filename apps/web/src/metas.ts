// Every component's meta.ts, without the demos: the build reads this in Node to write the link previews.
import type { AnticMeta } from '../../../packages/antics/src/types'

export const METAS = Object.values(import.meta.glob<AnticMeta>('../../../packages/antics/src/components/*/meta.ts', { eager: true, import: 'meta' }))
