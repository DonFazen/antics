import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'progress-rope-tug',
  name: 'ProgressRopeTug',
  title: 'Rope Tug Bar',
  category: 'waiting',
  goes: ['bar', 'card'],
  catalogId: 'M0513',
  description:
    'A progress bar made of thick rope strung between two posts, with a knot and a little flag at the real percentage. Pull the knot, or any part of the rope, and it stretches and hums; let go and it twangs, throwing off dust and flapping the flag. At 100% the rope lets go of its post and whips away.',
  tags: ['progress', 'rope', 'tug', 'twang', 'flag'],
  tech: 'canvas',
  interaction: ['drag', 'hover', 'keys'],
  reducedMotion: 'A still rope that bends while you pull it.',
  maxObjects: 40,
  props: [
    { name: 'value', type: 'number', description: 'Real progress, 0 to 1. At 1 `children` show in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once the wait is over.' },
    { name: 'thickness', type: 'number', default: '15', range: [6, 26, 1], description: 'Thickness of the rope in px.' },
    { name: 'color', type: 'string', default: '"#ff9f43"', description: 'Colour of the finished part, the knot and the flag.' },
    { name: 'ropeColor', type: 'string', default: '"#c9b28f"', description: 'Colour of the rope still to go.' },
    { name: 'postColor', type: 'string', default: '"#7c5a3c"', description: 'Colour of the posts.' },
    { name: 'showValue', type: 'boolean', default: 'true', description: 'Print the percentage on the flag.' },
    { name: 'bounce', type: 'number', default: '0.5', range: [0, 1, 0.05], description: 'How long the rope hums: 0 stops dead, 1 goes on.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<ProgressRopeTug value={sent / total}>
  <Result />
</ProgressRopeTug>`,
  tryIt: 'Pull the knot a long way up or down, then let go.',
  since: '0.4.0',
}
