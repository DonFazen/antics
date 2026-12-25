import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'skeleton-string-pluck',
  name: 'SkeletonStringPluck',
  title: 'Pluckable Skeleton Lines',
  category: 'waiting',
  catalogId: 'M0532',
  description:
    'Skeleton text lines that act like strings. Sweep the pointer across them and each line is caught, stretched and released to vibrate, shorter lines faster, with an optional soft tone. They stop and become the real content the moment it arrives.',
  tags: ['skeleton', 'loading', 'placeholder', 'strings', 'strum'],
  tech: 'canvas',
  interaction: ['hover', 'swipe'],
  reducedMotion: 'Plain, still placeholder lines. Nothing vibrates.',
  maxObjects: 12,
  props: [
    { name: 'done', type: 'boolean', default: 'false', description: 'The data has arrived: render `children` instead, in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'The real content, shown once `done` is true.' },
    { name: 'lines', type: 'number[]', default: '[0.94, 1, 0.8, 0.56]', description: 'One entry per line: its width as a fraction of the container. Up to 12.' },
    { name: 'thickness', type: 'number', default: '10', description: 'Line thickness in px.' },
    { name: 'gap', type: 'number', default: '12', description: 'Space between lines in px.' },
    { name: 'color', type: 'string', default: '"rgba(128,140,165,.32)"', description: 'Placeholder colour.' },
    { name: 'glow', type: 'string', default: '"#6ea8fe"', description: 'Colour a line glows while it vibrates.' },
    { name: 'sound', type: 'boolean', default: 'false', description: 'Play a soft tone per pluck, pitched by line length. Silent until the user has clicked or pressed a key on the page.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the status region.' },
    ...COMMON_PROPS,
  ],
  usage: `<SkeletonStringPluck done={!!article} lines={[0.9, 1, 0.7]}>
  <p>{article?.summary}</p>
</SkeletonStringPluck>`,
  tryIt: 'Sweep the cursor up and down across the grey lines to strum them. Move slowly to see a line stretch before it lets go.',
}
