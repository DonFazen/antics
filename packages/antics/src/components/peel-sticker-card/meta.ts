import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'peel-sticker-card',
  name: 'PeelStickerCard',
  title: 'Peel-Away Sticker',
  category: 'cursor-toys',
  catalogId: 'M0843',
  description:
    'Turns an image or card into a sticker with one corner slightly lifted. Drag any corner and it folds back along a true crease, showing a paper back, a curl shadow and whatever you put underneath. Let go and it presses itself back down. Clicks on the card still work.',
  tags: ['card', 'image', 'sticker', 'peel', 'drag'],
  tech: 'canvas',
  interaction: ['hover', 'drag', 'release'],
  reducedMotion: 'The resting corner stays lifted and still. Dragging follows the pointer directly and the sticker lies back at once on release.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The sticker: an image or card.' },
    { name: 'under', type: 'ReactNode', description: 'What is stuck underneath, shown as the sticker peels. A bonus, not required content.' },
    { name: 'back', type: 'string', default: '"#eceef2"', description: 'Colour of the paper back.' },
    { name: 'radius', type: 'number', default: '12', description: 'Corner radius of the sticker, in px. Match the card.' },
    { name: 'corner', type: '"tl" | "tr" | "br" | "bl"', default: '"br"', description: 'The corner that sits slightly lifted at rest.' },
    { name: 'lift', type: 'number', default: '30', description: 'How far that corner is lifted at rest, in px. 0 lies flat.' },
    ...COMMON_PROPS,
  ],
  usage: `<PeelStickerCard radius={16} under={<PromoCode code="ANTICS20" />}>
  <img src="/sticker.png" alt="Mystery deal" width={280} height={170} style={{ borderRadius: 16 }} />
</PeelStickerCard>`,
  tryIt: 'Grab the lifted corner and drag it across the sticker to see what is underneath, then let go. Any of the four corners will peel.',
  since: '0.2.0',
}
