import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'tape-tracking-mode',
  name: 'TapeTrackingMode',
  title: 'Tape Tracking Mode',
  category: 'easter-eggs',
  goes: ['page', 'card'],
  catalogId: 'M0917',
  description:
    'A video player with a cassette half in the slot. Push it in, or type "tape", and your UI plays like a worn tape: bent lines, colour bleed and rolling snow. Turn the tracking wheel until the picture clears, pause it, wind it back and forth, and eject it to get the page back.',
  tags: ['video', 'tape', 'retro', 'glitch', 'secret-word'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'type', 'keys'],
  reducedMotion: 'Shows one still, slightly worn picture. The wheel still clears it.',
  maxObjects: 400,
  props: [
    { name: 'children', type: 'ReactNode', description: 'What is on the tape.' },
    { name: 'open', type: 'boolean', description: 'Push the tape in or eject it from code.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'Called when the tape goes in or comes out.' },
    { name: 'word', type: 'string', default: '"tape"', description: 'Secret word that loads the tape.' },
    { name: 'tapeLabel', type: 'string', default: '"Summer 91, do not erase"', description: 'Handwriting on the tape label.' },
    { name: 'labelColor', type: 'string', default: '"#ffd65c"', description: 'Colour of the tape label.' },
    { name: 'deckColor', type: 'string', default: '"#23252d"', description: 'Colour of the player.' },
    { name: 'wear', type: 'number', default: '0.5', range: [0, 1, 0.05], description: 'How worn the tape is.' },
    { name: 'deck', type: 'boolean', default: 'true', description: 'Show the player under the picture.' },
    ...COMMON_PROPS,
  ],
  usage: `<TapeTrackingMode tapeLabel="Our launch party">
  <Hero />
</TapeTrackingMode>`,
  tryIt: 'Push the cassette in, then drag the TRACKING wheel until the picture clears.',
  since: '0.4.0',
}
