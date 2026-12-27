import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'songkran-bucket-douse',
  name: 'SongkranBucketDouse',
  title: 'Songkran Bucket Douse',
  category: 'asian-festivals',
  goes: ['card', 'bar'],
  catalogId: 'M0099',
  description:
    'A brimming bucket stands on your card. Pick it up, swing it and let go: the water flies out in the direction you threw it, drenches the card and runs down in rivulets. The drops bead on the surface until they dry, or you wipe them off with the cursor.',
  tags: ['songkran', 'water', 'splash', 'wipe', 'throw'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'hover'],
  reducedMotion: 'Letting go of the bucket covers the card in still drops at once. They can be wiped off.',
  season: { from: '04-10', to: '04-18', label: 'Songkran' },
  maxObjects: 300,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card that gets soaked.' },
    { name: 'bucket', type: 'string', default: '"#ff4f8b"', description: 'Bucket colour.' },
    { name: 'water', type: 'string', default: '"#58c4ff"', description: 'Water colour.' },
    { name: 'size', type: 'number', default: '84', description: 'Bucket width, in px.', range: [50, 100, 2] },
    { name: 'amount', type: 'number', default: '1', description: 'How much water it holds.', range: [0.4, 2, 0.1] },
    { name: 'drying', type: 'number', default: '9', description: 'Seconds the card takes to dry by itself.', range: [2, 30, 1] },
    { name: 'onSplash', type: '() => void', description: 'Called when a throw hits the card.' },
    ...COMMON_PROPS,
  ],
  usage: `<SongkranBucketDouse>
  <Card />
</SongkranBucketDouse>`,
  tryIt: 'Grab the bucket, swing it over the card and let go. Then wipe off the drops.',
  since: '0.4.0',
}
