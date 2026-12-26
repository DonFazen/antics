import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'spinner-orbit-sling',
  name: 'SpinnerOrbitSling',
  title: 'Orbit Sling',
  category: 'waiting',
  goes: ['card'],
  catalogId: 'M0503',
  description:
    'A loading spinner that is a tiny solar system. Pull any planet outwards on its elastic band and let go: it slings through a long looping orbit with a glowing trail, grazing the sun and throwing sparks, before it eases back to its own ring. When the wait ends the planets fall into the sun, which bursts over your content.',
  tags: ['spinner', 'planets', 'slingshot', 'gravity', 'drag'],
  tech: 'canvas',
  interaction: ['drag', 'flick', 'keys'],
  reducedMotion: 'A still solar system. A planet can still be pulled and goes straight back.',
  maxObjects: 64,
  props: [
    { name: 'done', type: 'boolean', description: 'The wait is over: `children` show in the same render, and the ending plays over them without blocking anything.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once the wait is over.' },
    { name: 'size', type: 'number', default: '170', range: [70, 240, 5], description: 'Width and height in px. Slung planets fly up to 40% further out.' },
    { name: 'colors', type: 'string[]', default: '["#5ec8ff","#ff8a5c","#b18cff","#5fe0a8"]', description: 'One planet per colour, up to 7.' },
    { name: 'sunColor', type: 'string', default: '"#ffc53d"', description: 'Colour of the sun, its glow and its sparks.' },
    { name: 'speed', type: 'number', default: '1', range: [0.2, 3, 0.1], description: 'How fast everything moves.' },
    { name: 'trail', type: 'number', default: '1', range: [0, 2, 0.1], description: 'Length of the tails.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<SpinnerOrbitSling done={!isLoading}>
  <Results />
</SpinnerOrbitSling>`,
  tryIt: 'Pull a planet away from the sun, then let go.',
  since: '0.4.0',
}
