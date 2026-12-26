import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'upload-rocket-climb',
  name: 'UploadRocketClimb',
  title: 'Upload Rocket Climb',
  category: 'waiting',
  goes: ['card'],
  catalogId: 'M0538',
  description:
    'An upload shown as a rocket climbing from the clouds to the moon, its height always the real percentage. Steer it with the pointer or drag it anywhere: clouds burst into puffs as it flies through, and every star it touches falls in line behind it. When the upload is done it reaches the moon in a burst of fireworks and your file is there.',
  tags: ['upload', 'rocket', 'space', 'stars', 'progress'],
  tech: 'canvas',
  interaction: ['move', 'drag', 'fling', 'keys'],
  reducedMotion: 'A still sky with the rocket at the right height. It can still be dragged.',
  maxObjects: 110,
  props: [
    { name: 'value', type: 'number', description: 'Real progress, 0 to 1. At 1 `children` show in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once the wait is over.' },
    { name: 'height', type: 'number', default: '270', range: [180, 420, 10], description: 'Height of the sky in px.' },
    { name: 'color', type: 'string', default: '"#ff5a5f"', description: 'Colour of the nose, fins and window ring.' },
    { name: 'flameColor', type: 'string', default: '"#ffb52e"', description: 'Colour of the flame.' },
    { name: 'skyColors', type: 'string[]', default: '["#0b1030","#2b3a86","#6f8fe0"]', description: 'Colours of the sky from top to bottom.' },
    { name: 'starColor', type: 'string', default: '"#ffe27a"', description: 'Colour of the stars.' },
    { name: 'stars', type: 'number', default: '6', range: [0, 14, 1], description: 'How many stars to collect are in the sky at once.' },
    { name: 'clouds', type: 'number', default: '4', range: [0, 8, 1], description: 'How many clouds.' },
    { name: 'label', type: 'string', default: '"Uploading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<UploadRocketClimb value={sent / total}>
  <FileRow name="trailer.mp4" />
</UploadRocketClimb>`,
  tryIt: 'Move over the sky to steer the rocket through the stars, or grab it and let go.',
  since: '0.4.0',
}
