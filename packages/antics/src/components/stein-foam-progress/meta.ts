import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'stein-foam-progress',
  name: 'SteinFoamProgress',
  title: 'Stein Foam Progress',
  category: 'holidays',
  goes: ['card', 'page'],
  catalogId: 'M0225',
  since: '0.4.0',
  description:
    'A glass mug that fills as your progress rises, with a head of foam that spills over the rim at 100 percent. Swipe across the top to knock the foam off, then watch it build again; or pick the mug up and shake it.',
  tags: ['oktoberfest', 'progress', 'foam', 'liquid', 'drag'],
  tech: 'canvas',
  interaction: ['swipe', 'drag', 'click'],
  reducedMotion: 'The mug shows the right level and foam at once, with no pouring, sloshing or flying foam.',
  season: { from: '09-15', to: '10-06', label: 'Oktoberfest' },
  maxObjects: 124,
  props: [
    { name: 'value', type: 'number', default: '0.6', range: [0, 1, 0.01], description: 'Progress, 0 to 1.' },
    { name: 'size', type: 'number', default: '150', range: [80, 220, 5], description: 'Width of the glass in px.' },
    { name: 'color', type: 'string', default: '"#f0a51e"', description: 'Colour of the drink.' },
    { name: 'foamColor', type: 'string', default: '"#fff6e0"', description: 'Colour of the foam.' },
    { name: 'foam', type: 'number', default: '1', range: [0, 1.6, 0.1], description: 'How tall the head of foam is.' },
    { name: 'showValue', type: 'boolean', default: 'true', description: 'Print the percentage on the glass.' },
    { name: 'label', type: 'string', default: '"Progress"', description: 'Name read out by screen readers.' },
    { name: 'onFull', type: '() => void', description: 'Called when the glass is full and the foam spills over.' },
    ...COMMON_PROPS,
  ],
  usage: `<SteinFoamProgress value={done / total} label="Upload" />`,
  tryIt: 'Press "Pour more" until it spills over, then swipe fast across the foam.',
}
