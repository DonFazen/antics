import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'sprinkler-arc-lawn',
  name: 'SprinklerArcLawn',
  title: 'Sprinkler Arc Lawn',
  category: 'seasons',
  goes: ['card', 'bar'],
  catalogId: 'M0280',
  since: '0.4.0',
  description:
    'A brass sprinkler waters the lawn on top of your card. Take hold of it to aim the jet: wherever the water lands, grass shoots up and flowers open. Get the whole lawn blooming and a rainbow comes out. Put the cursor in the jet and it turns to mist.',
  tags: ['summer', 'garden', 'water', 'flowers', 'rainbow'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'hover'],
  reducedMotion: 'A still lawn. Dragging the sprinkler still makes flowers grow, without spray.',
  season: { from: '05-01', to: '08-31', label: 'Summer' },
  maxObjects: 290,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card with the lawn on top.' },
    { name: 'running', type: 'boolean', default: 'true', description: 'Whether the water is running to begin with.' },
    { name: 'pressure', type: 'number', default: '1', description: 'Water pressure.', range: [0.5, 1.5, 0.1] },
    { name: 'growth', type: 'number', default: '1', description: 'How fast things grow.', range: [0.3, 4, 0.1] },
    { name: 'position', type: 'number', default: '0.5', description: 'Where the sprinkler stands along the top, 0 (left) to 1 (right).', range: [0, 1, 0.05] },
    { name: 'grass', type: 'string', default: '"#58b947"', description: 'Grass colour.' },
    { name: 'water', type: 'string', default: '"#8fd4ff"', description: 'Water colour.' },
    { name: 'flowerColors', type: 'string[]', default: '["#ff6fa3","#ffd23f","#ff8a4c","#b98cff","#ffffff"]', description: 'Flower colours, used in turn.' },
    { name: 'onBloom', type: '() => void', description: 'Called when the whole lawn is in bloom.' },
    ...COMMON_PROPS,
  ],
  usage: `<SprinklerArcLawn>
  <Card />
</SprinklerArcLawn>`,
  tryIt: 'Drag the sprinkler to aim the water and make the whole lawn bloom. Tap it to turn it off.',
}
