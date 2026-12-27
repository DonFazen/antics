import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'owl-watch-eyes',
  name: 'OwlWatchEyes',
  title: 'Owl Watch Eyes',
  category: 'easter-eggs',
  goes: ['card', 'bar', 'input'],
  catalogId: 'M0353',
  description:
    'An owl on the corner of a card never takes its eyes off the cursor. Circle it and its head turns with you, round and round, until it can go no further and whips back in a cloud of feathers. Hover for a slow blink, tap it and it flies to the other corner.',
  tags: ['owl', 'night', 'eyes', 'pet', 'cursor', 'bird'],
  tech: 'canvas',
  interaction: ['move', 'hover', 'click'],
  reducedMotion: 'Only the eyes follow the cursor. Tapping moves the owl straight to the other corner.',
  maxObjects: 41,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or bar the owl perches on. Leave about 200 px above it for the flight.' },
    { name: 'size', type: 'number', default: '118', range: [70, 150, 2], description: 'Height of the owl in px.' },
    { name: 'side', type: '"left" | "right"', default: '"right"', description: 'Which top corner it starts on.' },
    { name: 'color', type: 'string', default: '"#8a6a4f"', description: 'Feather colour.' },
    { name: 'bellyColor', type: 'string', default: '"#f2e2c6"', description: 'Colour of the face and belly.' },
    { name: 'eyeColor', type: 'string', default: '"#ffc83d"', description: 'Eye colour.' },
    { name: 'turns', type: 'number', default: '2', range: [1, 4, 0.5], description: 'Turns of the head before it whips back.' },
    { name: 'onUnwind', type: '() => void', description: 'Called when the wound-up head whips back.' },
    ...COMMON_PROPS,
  ],
  usage: `<OwlWatchEyes>
  <Card />
</OwlWatchEyes>`,
  tryIt: 'Move the cursor in circles round the owl until its head can turn no further, then tap it.',
  since: '0.4.0',
}
