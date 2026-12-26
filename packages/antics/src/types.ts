/** Metadata every component ships next to its code. The site is generated from it. */

export type CategoryId =
  | 'asian-festivals'
  | 'holidays'
  | 'seasons'
  | 'downtime'
  | 'waiting'
  | 'wins'
  | 'cursor-toys'
  | 'easter-eggs'

export interface PropDoc {
  name: string
  type: string
  default?: string
  description: string
  /** Sensible slider limits for a number, `[min, max, step]`. Gives it a control on the site. */
  range?: [min: number, max: number, step?: number]
}

/** What a component is put on. */
export type Place = 'button' | 'bar' | 'input' | 'card' | 'text' | 'page'

export interface AnticMeta {
  /** kebab-case, same as the folder name and the import path `antics-ui/<slug>`. */
  slug: string
  /** Exported React component name. */
  name: string
  /** Human title. */
  title: string
  category: CategoryId
  /** What it goes on, best fit first. */
  goes?: Place[]
  /** Internal idea number, if it has one. */
  catalogId?: string
  /** One or two sentences: what you see, what it attaches to, how you play. */
  description: string
  /** 3 to 6 short lowercase tags. */
  tags: string[]
  /** How it draws. */
  tech: 'canvas' | 'dom' | 'svg'
  /** How the user plays with it, e.g. "drag", "hover", "click", "type", "keys". */
  interaction: string[]
  /** What happens under prefers-reduced-motion, in a few words. */
  reducedMotion: string
  /** Suggested yearly window, "MM-DD" both ends. Omit for all-year antics. */
  season?: { from: string; to: string; label: string }
  /** Upper bound on simultaneously animated objects. */
  maxObjects: number
  props: PropDoc[]
  /** Copy-paste usage example (JSX only, no import line). */
  usage: string
  /** One line telling a first-time visitor what to try in the preview. */
  tryIt: string
  /** Library version this antic first shipped in, e.g. "0.2.0". Omitted means 0.1.0. */
  since?: string
}

export const COMMON_PROPS: PropDoc[] = [
  { name: 'active', type: 'boolean', default: 'true', description: 'Turn it off without unmounting.' },
  { name: 'from', type: '"MM-DD"', description: 'Start of the yearly window. Needs `to`.' },
  { name: 'to', type: '"MM-DD"', description: 'End of the yearly window, inclusive. May wrap past new year.' },
]
