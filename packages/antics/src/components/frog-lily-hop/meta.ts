import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'frog-lily-hop',
  name: 'FrogLilyHop',
  title: 'Frog Lily Hop',
  category: 'easter-eggs',
  goes: ['page', 'card'],
  catalogId: 'M0351',
  description:
    'A frog treats the tops of your cards as lily pads. Press anywhere and it blows up its throat; let go and it leaps there, higher the longer you held. It snaps flies out of the air with its tongue, and a miss ends in a splash.',
  tags: ['frog', 'pond', 'hop', 'flies', 'pet', 'spring'],
  tech: 'canvas',
  interaction: ['press and hold', 'click', 'move'],
  reducedMotion: 'The frog sits still and moves straight to where you press. The flies do not move.',
  season: { from: '03-20', to: '06-20', label: 'Spring (northern hemisphere)' },
  maxObjects: 60,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the frog hops about in.' },
    { name: 'size', type: 'number', default: '72', range: [40, 110, 2], description: 'Width of the frog in px.' },
    { name: 'color', type: 'string', default: '"#5cbf4a"', description: 'Frog colour.' },
    { name: 'bellyColor', type: 'string', default: '"#eaf3b8"', description: 'Colour of the belly and throat.' },
    { name: 'splashColor', type: 'string', default: '"#8fdcf0"', description: 'Colour of splashes at the bottom of the area.' },
    { name: 'flies', type: 'number', default: '3', range: [0, 8, 1], description: 'How many flies buzz about, at most 8.' },
    { name: 'spring', type: 'number', default: '1', range: [0.4, 2, 0.1], description: 'How high it leaps.' },
    { name: 'pads', type: 'string', default: '"[data-pad]"', description: 'CSS selector for the things inside it can sit on.' },
    { name: 'onCatch', type: '() => void', description: 'Called when it catches a fly.' },
    ...COMMON_PROPS,
  ],
  usage: `<FrogLilyHop>
  <section>
    <div data-pad>Card one</div>
    <div data-pad>Card two</div>
  </section>
</FrogLilyHop>`,
  tryIt: 'Press and hold on a card until the frog is full of air, then let go.',
  since: '0.4.0',
}
