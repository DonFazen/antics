import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'maintenance-cone-bowling',
  name: 'MaintenanceConeBowling',
  title: 'Cone Bowling',
  category: 'downtime',
  goes: ['page', 'card'],
  catalogId: 'M0404',
  description:
    'Traffic cones stand in a triangle on a stretch of road under your maintenance message, with a bowling ball in front. Flick the ball up the road and the cones go flying. They hop back into place for the next throw, and tumble away for good when the site reopens.',
  tags: ['maintenance', 'bowling', 'traffic cones', 'throw', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'keys'],
  reducedMotion: 'The cones stand still. Enter on the ball counts as a strike without the flying.',
  maxObjects: 11,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your maintenance message, shown above the road.' },
    { name: 'open', type: 'boolean', default: 'false', description: 'The site is open again: the cones tumble off the road for good.' },
    { name: 'rows', type: 'number', default: '4', range: [1, 4, 1], description: 'Rows of cones. Four rows make ten cones.' },
    { name: 'coneColor', type: 'string', default: '"#ff6a1a"', description: 'Cone colour.' },
    { name: 'ballColor', type: 'string', default: '"#3f6bff"', description: 'Ball colour.' },
    { name: 'roadColor', type: 'string', default: '"#2a2f3b"', description: 'Road colour.' },
    { name: 'strikeText', type: 'string', default: '"STRIKE!"', description: 'Shown when every cone goes down.' },
    { name: 'height', type: 'number', default: '240', range: [190, 270, 10], description: 'Height of the road in px.' },
    { name: 'onThrow', type: '(down: number) => void', description: 'Called when a throw is over, with the cones knocked down.' },
    ...COMMON_PROPS,
  ],
  usage: `<MaintenanceConeBowling open={isOpen}>
  <h1>Back at 14:30</h1>
</MaintenanceConeBowling>`,
  tryIt: 'Flick the ball up the road at the cones. Then press "Reopen the site" to clear them away.',
  since: '0.4.0',
}
