import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'download-bucket-catch',
  name: 'DownloadBucketCatch',
  title: 'Download Bucket Catch',
  category: 'waiting',
  goes: ['card', 'button'],
  catalogId: 'M0542',
  description:
    'A download shown as fat drops falling into a see-through bucket. Slide the bucket about to catch them: it tips as it goes, and the water slops and splashes. Missed drops burst on the floor. The water level is always the real percentage, whatever you catch, and a full bucket becomes your open-file button.',
  tags: ['download', 'bucket', 'drops', 'water', 'catch'],
  tech: 'canvas',
  interaction: ['move', 'drag', 'fling', 'keys'],
  reducedMotion: 'A still bucket filled to the right level.',
  maxObjects: 100,
  props: [
    { name: 'value', type: 'number', description: 'Real progress, 0 to 1. At 1 `children` show in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once the wait is over.' },
    { name: 'height', type: 'number', default: '210', range: [150, 320, 5], description: 'Height of the scene in px.' },
    { name: 'size', type: 'number', default: '104', range: [60, 160, 4], description: 'Width of the bucket in px.' },
    { name: 'dropColor', type: 'string', default: '"#38bdf8"', description: 'Colour of the drops and the water.' },
    { name: 'bucketColor', type: 'string', default: '"#ff8a4c"', description: 'Colour of the bucket rim and handle.' },
    { name: 'rain', type: 'number', default: '5', range: [0, 16, 1], description: 'Drops per second.' },
    { name: 'dropSize', type: 'number', default: '9', range: [4, 16, 1], description: 'Size of a drop in px.' },
    { name: 'label', type: 'string', default: '"Downloading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<DownloadBucketCatch value={received / total}>
  <a href={url}>Open report.pdf</a>
</DownloadBucketCatch>`,
  tryIt: 'Slide the bucket from side to side to catch the drops.',
  since: '0.4.0',
}
