import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'meteor-shower-streaks',
  name: 'MeteorShowerStreaks',
  title: 'Meteor Shower Streaks',
  category: 'seasons',
  goes: ['card', 'page'],
  catalogId: 'M0312',
  since: '0.4.0',
  description:
    'A night sky opens above your card. Click it and a meteor comes down on that spot, or drag and let go to throw one yourself. They crash on the top edge in a burst of sparks and leave glowing rocks that bounce, roll and cool, and that you can pick up and throw again.',
  tags: ['summer', 'meteor', 'night sky', 'impact', 'throw'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'throw'],
  reducedMotion: 'Still stars. Clicking the sky places a glowing rock on the ledge.',
  season: { from: '08-01', to: '08-24', label: 'Perseid meteor shower' },
  maxObjects: 210,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card under the night sky.' },
    { name: 'rate', type: 'number', default: '14', description: 'Meteors per minute that fall by themselves.', range: [0, 60, 2] },
    { name: 'size', type: 'number', default: '13', description: 'Radius of a meteor in px.', range: [5, 18, 1] },
    { name: 'slant', type: 'number', default: '0.6', description: 'Direction they come from: -1 the left, 1 the right.', range: [-1, 1, 0.1] },
    { name: 'stars', type: 'number', default: '60', description: 'Background stars.', range: [0, 160, 10] },
    { name: 'tailColors', type: 'string[]', default: '["#7fd4ff","#ffb35c","#c79bff","#7dffc9"]', description: 'Tail colours, used in turn.' },
    { name: 'rock', type: 'string', default: '"#6b5a68"', description: 'Colour of the cooled rock.' },
    { name: 'onWish', type: '(total: number) => void', description: 'Called when a meteor is called down or thrown, with the total so far.' },
    ...COMMON_PROPS,
  ],
  usage: `<MeteorShowerStreaks from="08-01" to="08-24">
  <Card />
</MeteorShowerStreaks>`,
  tryIt: 'Click the sky above the card, then drag and let go to throw a meteor.',
}
