import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'shake-develop-photo',
  name: 'ShakeDevelopPhoto',
  title: 'Shake-to-Develop Photo',
  category: 'cursor-toys',
  goes: ['card'],
  catalogId: 'M0846',
  description:
    'An instant photo slides out blank and develops slowly, first the shadows, then the colour. Grab it and shake it and the picture comes up in a couple of seconds. Tap the finished photo to toss it aside and take the next. Screen readers can read the picture from the start.',
  tags: ['photo', 'image', 'instant', 'shake', 'reveal'],
  tech: 'dom',
  interaction: ['drag', 'shake', 'click', 'keys'],
  reducedMotion: 'The card stays still. The picture still fades in, and rubbing over it speeds that up.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'One picture, or several to take one after another. Each should fill its box.' },
    { name: 'caption', type: 'string | string[]', default: '""', description: 'Handwriting under the picture: one line, or one per picture.' },
    { name: 'width', type: 'number', default: '220', range: [130, 260, 5], description: 'Width of the photo, in px.' },
    { name: 'seconds', type: 'number', default: '16', range: [3, 60, 1], description: 'Seconds to develop if left alone.' },
    { name: 'shakeBoost', type: 'number', default: '1', range: [0.2, 3, 0.1], description: 'How much shaking helps.' },
    { name: 'frameColor', type: 'string', default: '"#f7f4ec"', description: 'Colour of the card.' },
    { name: 'filmColor', type: 'string', default: '"#20302f"', description: 'Colour of the undeveloped film.' },
    { name: 'inkColor', type: 'string', default: '"#39405a"', description: 'Colour of the handwriting.' },
    { name: 'onDeveloped', type: '(index: number) => void', description: 'Called once a photo has fully developed.' },
    ...COMMON_PROPS,
  ],
  usage: `<ShakeDevelopPhoto caption="Lisbon, May">
  <img src="/lisbon.jpg" alt="A tram in Lisbon" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
</ShakeDevelopPhoto>`,
  tryIt: 'Grab the photo and shake it until the picture appears. Tap it for the next one.',
  since: '0.4.0',
}
