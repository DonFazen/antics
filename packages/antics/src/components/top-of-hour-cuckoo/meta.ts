import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'top-of-hour-cuckoo',
  name: 'TopOfHourCuckoo',
  title: 'Top-of-Hour Cuckoo',
  category: 'easter-eggs',
  catalogId: 'M0902',
  description:
    'A tiny hatch sits on the top edge of a card. At the top of every hour it swings open and a cuckoo pops up once per hour struck, then the hatch shuts by itself. Click the bird while it is out to catch a feather for your tally, or knock on the closed hatch for a single call.',
  tags: ['clock', 'time trigger', 'bird', 'hourly', 'collectible'],
  tech: 'svg',
  interaction: ['click', 'keys'],
  reducedMotion: 'No popping: the hatch is simply open and the bird fades in once with a "cuckoo ×N" label, then fades out. Feathers fade in place.',
  maxObjects: 8,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card whose top edge has the hatch.' },
    { name: 'open', type: 'boolean', description: 'Open the hatch now without waiting for the hour, for a demo button.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The hatch opened (on the hour, or knocked on) or shut (finished, Escape).' },
    { name: 'strikes', type: 'number', default: 'hour on a 12-hour clock', description: 'Calls per appearance, 1 to 12.' },
    { name: 'hourly', type: 'boolean', default: 'true', description: 'Come out by itself at the top of every hour.' },
    { name: 'position', type: 'string', default: '"50%"', description: 'Where along the top edge the hatch sits, any CSS length.' },
    { name: 'color', type: 'string', default: '"#b9804d"', description: 'Hatch colour.' },
    { name: 'birdColor', type: 'string', default: '"#f6c64f"', description: 'Bird and feather colour.' },
    { name: 'onCatch', type: '(feathers: number) => void', description: 'A feather was caught by clicking the bird; receives the running total.' },
    ...COMMON_PROPS,
  ],
  usage: `<TopOfHourCuckoo onCatch={(n) => console.log(n, 'feathers')}>
  <Card />
</TopOfHourCuckoo>`,
  tryIt: 'It fires by itself on the hour. To see it now, press "Strike three" or click the little hatch on top of the card, then click the bird while it is out to catch a feather. Escape shuts the hatch.',
  since: '0.2.0',
}
