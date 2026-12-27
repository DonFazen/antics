import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'goldfish-scoop-poi',
  name: 'GoldfishScoopPoi',
  title: 'Goldfish Scoop',
  category: 'asian-festivals',
  goes: ['card', 'page'],
  catalogId: 'M0083',
  description:
    'A shallow summer-fair pool full of goldfish, with a paper scoop for a cursor. Press to dip it, slide it under a fish and let go: the fish flips through the air into the bowl. The paper goes soggy and tears, a new one follows, and a full bowl is poured back into the pool.',
  tags: ['summer-festival', 'goldfish', 'water', 'scoop', 'fair'],
  tech: 'canvas',
  interaction: ['press and hold', 'drag', 'click'],
  reducedMotion: 'Fish hold still. Dipping and lifting still puts them in the bowl at once.',
  season: { from: '07-01', to: '08-31', label: 'Summer festivals' },
  maxObjects: 124,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Shown over the pool, e.g. a heading. Buttons on it keep working.' },
    { name: 'fish', type: 'number', default: '9', description: 'How many fish.', range: [1, 20, 1] },
    { name: 'fishColors', type: 'string[]', default: '["#ff5a1f","#ff7a2e","#f7f3ea","#2b2430"]', description: 'Fish colours, shared out in turn.' },
    { name: 'water', type: 'string', default: '"#1aa3c4"', description: 'Water colour.' },
    { name: 'color', type: 'string', default: '"#ff5a8a"', description: 'Colour of the scoop and the bowl.' },
    { name: 'paper', type: 'number', default: '5', description: 'Seconds the paper lasts under water.', range: [1, 20, 0.5] },
    { name: 'height', type: 'number', default: '270', description: 'Height of the pool, in px.', range: [180, 280, 5] },
    { name: 'onCatch', type: '(count: number) => void', description: 'Called with the number of fish in the bowl.' },
    ...COMMON_PROPS,
  ],
  usage: `<GoldfishScoopPoi height={270} onCatch={setCount} />`,
  tryIt: 'Hold the scoop under a fish, then let go to lift it out.',
  since: '0.4.0',
}
