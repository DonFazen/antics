import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'stackable-card-tower',
  name: 'StackableCardTower',
  title: 'Card Tower',
  category: 'cursor-toys',
  goes: ['card', 'page'],
  catalogId: 'M0787',
  description:
    'Turns a grid of cards into solid blocks. Pick them up and stack them as high as you dare: they rest, lean, slide and topple with proper physics. Double-click the empty floor, or change a prop, and every card goes back to its place.',
  tags: ['cards', 'stack', 'tower', 'build', 'physics'],
  tech: 'dom',
  interaction: ['drag', 'throw', 'build', 'double-click'],
  reducedMotion: 'Cards can still be picked up and stacked. When you let go they are shown where they come to rest, without the fall.',
  maxObjects: 24,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The cards. Each child becomes one solid block you can pick up.' },
    { name: 'grip', type: 'number', default: '0.6', range: [0, 1.5, 0.05], description: 'How well cards grip each other.' },
    { name: 'gravity', type: 'number', default: '1700', range: [200, 4000, 100], description: 'Downward pull in px/s².' },
    { name: 'gap', type: 'number', default: '12', range: [0, 40, 1], description: 'Space between cards at home, in px.' },
    { name: 'resetKey', type: 'string | number', description: 'Change this to send every card back to its place.' },
    { name: 'onTower', type: '(levels: number) => void', description: 'The cards have come to rest: how many levels the tallest tower has.' },
    ...COMMON_PROPS,
  ],
  usage: `<StackableCardTower style={{ height: 420 }} onTower={setLevels}>
  {projects.map((p) => <ProjectCard key={p.id} {...p} />)}
</StackableCardTower>`,
  tryIt: 'Drag the cards on top of one another and see how tall a tower you can build, then throw one at it.',
  since: '0.4.0',
}
