import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'yoyo-balloon-bob',
  name: 'YoyoBalloonBob',
  title: 'Water Yo-yo Balloon',
  category: 'asian-festivals',
  goes: ['button', 'bar', 'card'],
  catalogId: 'M0085',
  description:
    'A painted water balloon from a summer festival stall hangs under a button on its elastic. Bat it, bounce it, or slap it up into the button, which jolts. Pull it too far and it bursts all over the place, then a fresh one fills up.',
  tags: ['summer-festival', 'balloon', 'water', 'elastic', 'bounce'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'hover'],
  reducedMotion: 'The balloon hangs still. It still follows your hand and bursts when pulled too far, without the splash.',
  season: { from: '07-01', to: '08-31', label: 'Summer festivals' },
  maxObjects: 131,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The button or bar the balloon hangs from.' },
    { name: 'color', type: 'string', default: '"#2f7bff"', description: 'Balloon colour.' },
    { name: 'stripeColors', type: 'string[]', default: '["#ffffff","#ff4d6d","#ffd23f"]', description: 'Colours of the painted stripes, up to six.' },
    { name: 'size', type: 'number', default: '78', description: 'Balloon width, in px.', range: [44, 110, 2] },
    { name: 'length', type: 'number', default: '66', description: 'Length of the elastic at rest, in px.', range: [30, 130, 2] },
    { name: 'strength', type: 'number', default: '95', description: 'How far the elastic stretches before the balloon bursts, in px.', range: [40, 260, 5] },
    { name: 'bounce', type: 'number', default: '0.6', description: 'Bounciness, 0 to 1.', range: [0, 1, 0.05] },
    { name: 'onBurst', type: '() => void', description: 'Called when the balloon bursts.' },
    ...COMMON_PROPS,
  ],
  usage: `<YoyoBalloonBob>
  <button>Book tickets</button>
</YoyoBalloonBob>`,
  tryIt: 'Pull the balloon down and let go, then pull it until it bursts.',
  since: '0.4.0',
}
