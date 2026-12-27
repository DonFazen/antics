import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'fish-school-boids',
  name: 'FishSchoolBoids',
  title: 'Fish School Boids',
  category: 'seasons',
  goes: ['page', 'card'],
  catalogId: 'M0326',
  description:
    'A school of fish swims around the cards on a page. Rush at it with the cursor and it bursts apart, then closes up again. Press on open water to pour in food: the whole school races for it, and every fish gets visibly rounder with each mouthful.',
  tags: ['fish', 'school', 'boids', 'summer', 'feed', 'cursor'],
  tech: 'canvas',
  interaction: ['press and hold', 'click', 'move'],
  reducedMotion: 'The fish are still. Food you drop is eaten at once and the nearest fish gets rounder.',
  season: { from: '06-01', to: '08-31', label: 'Summer (northern hemisphere)' },
  maxObjects: 118,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the school swims in.' },
    { name: 'count', type: 'number', default: '18', range: [1, 40, 1], description: 'How many fish, at most 40.' },
    { name: 'size', type: 'number', default: '34', range: [16, 56, 1], description: 'Length of a fish in px.' },
    { name: 'speed', type: 'number', default: '1', range: [0.3, 2, 0.1], description: 'Swimming speed.' },
    { name: 'colors', type: 'string[]', default: '["#ff8a4c","#ffd15c","#5cc8ff","#ff7fa8"]', description: 'Fish colours, used in turn.' },
    { name: 'foodColor', type: 'string', default: '"#ffb84d"', description: 'Colour of the food.' },
    { name: 'avoid', type: 'string', default: '"button, input, [data-reef]"', description: 'CSS selector for the things inside that the fish swim round and food lands on.' },
    { name: 'onEat', type: '() => void', description: 'Called each time a fish eats something.' },
    ...COMMON_PROPS,
  ],
  usage: `<FishSchoolBoids>
  <section>
    <div data-reef>Card one</div>
    <div data-reef>Card two</div>
  </section>
</FishSchoolBoids>`,
  tryIt: 'Press and hold on open water to pour food, then whip the cursor through the school.',
  since: '0.4.0',
}
