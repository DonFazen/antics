import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'googly-eyes-avatar',
  name: 'GooglyEyesAvatar',
  title: 'Googly Eyes Avatar',
  category: 'cursor-toys',
  catalogId: 'M0842',
  description:
    'Sticks a pair of googly eyes on any avatar or image. The pupils follow the cursor around the page, come loose and rattle around the rim when you whack past them or scroll fast, and blink when you click.',
  tags: ['avatar', 'eyes', 'cursor', 'follow', 'rattle'],
  tech: 'canvas',
  interaction: ['move', 'whack', 'click', 'scroll'],
  reducedMotion: 'Shows still eyes looking slightly down. They do not follow or rattle.',
  maxObjects: 8,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The avatar or image the eyes sit on.' },
    {
      name: 'eyes',
      type: '[number, number][]',
      default: '[[0.34, 0.42], [0.66, 0.42]]',
      description: 'Eye centres as [x, y] fractions of the box (up to 8).',
    },
    { name: 'size', type: 'number', default: '0.15', description: 'Eye radius as a fraction of the shorter side.' },
    { name: 'color', type: 'string', default: '"#fff"', description: 'Colour of the white of the eye.' },
    { name: 'pupil', type: 'string', default: '"#14161c"', description: 'Pupil colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<GooglyEyesAvatar eyes={[[0.36, 0.4], [0.64, 0.4]]}>
  <img src={user.avatar} alt={user.name} width={96} height={96} />
</GooglyEyesAvatar>`,
  tryIt: 'Move the cursor around and the eyes follow. Whip it fast across a face to rattle the pupils, and click a face to make it blink.',
}
