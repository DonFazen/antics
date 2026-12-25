import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'upload-marble-jar',
  name: 'UploadMarbleJar',
  title: 'Chunk Marble Jar',
  category: 'waiting',
  catalogId: 'M0541',
  description:
    'An upload shown as a glass jar: every chunk that arrives drops in as a marble, and the jar is sized so the whole file fills it. Drag the jar to shake the marbles about. The marble count is always the real percentage, and at 100% the jar is replaced by your finished-file row.',
  tags: ['upload', 'progress', 'marbles', 'physics', 'shake'],
  tech: 'canvas',
  interaction: ['drag', 'shake', 'arrow keys'],
  reducedMotion: 'Marbles appear already settled, with no drop or shake animation.',
  maxObjects: 40,
  props: [
    { name: 'value', type: 'number', description: 'Real progress, 0 to 1. Each marble is one equal share; at 1 `children` render instead.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once `value` reaches 1, such as the finished file row.' },
    { name: 'size', type: 'number', default: '96', description: 'Jar width in px. The jar is 1.2 times as tall.' },
    { name: 'capacity', type: 'number', default: '20', description: 'Marbles in a full jar, 4 to 40.' },
    { name: 'colors', type: 'string[]', default: 'five soft colours', description: 'Marble colours, used in turn.' },
    { name: 'glassColor', type: 'string', default: '"rgba(190,205,230,.7)"', description: 'Colour of the glass outline.' },
    { name: 'label', type: 'string', default: '"Uploading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<UploadMarbleJar value={sent / total} label="Uploading video.mp4">
  <FileRow name="video.mp4" />
</UploadMarbleJar>`,
  tryIt: 'Grab the jar and shake it to rattle the marbles. Arrow keys jolt it too.',
  since: '0.2.0',
}
