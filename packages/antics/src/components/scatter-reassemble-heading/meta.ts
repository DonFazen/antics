import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'scatter-reassemble-heading',
  name: 'ScatterReassembleHeading',
  title: 'Scatter Heading',
  category: 'cursor-toys',
  goes: ['text'],
  catalogId: 'M0808',
  description:
    'Swipe through a heading and the letters you hit are knocked flying in bright colours. They tumble, bump into each other and bounce along the ground, then hop back to spell the words again. Press it to blow it apart. The heading stays real text underneath.',
  tags: ['text', 'heading', 'letters', 'physics', 'swipe'],
  tech: 'canvas',
  interaction: ['swipe', 'click'],
  reducedMotion: 'Letters you swipe or press change colour for a moment and stay in place.',
  maxObjects: 80,
  props: [
    { name: 'text', type: 'string', default: '"Swipe right through"', description: 'The heading.' },
    { name: 'as', type: "'h1' | 'h2' | 'h3' | 'p' | 'span'", default: "'h2'", description: 'Tag to render.' },
    { name: 'colors', type: 'string[]', default: '["#ff5d73","#ffb020","#3ecf8e","#4aa8ff","#b07cff"]', description: 'Colours the letters turn in the air.' },
    { name: 'power', type: 'number', default: '1', range: [0.3, 2, 0.1], description: 'How hard letters are knocked.' },
    { name: 'hold', type: 'number', default: '1.2', range: [0.3, 5, 0.1], description: 'Seconds letters lie about before hopping home.' },
    { name: 'gravity', type: 'number', default: '1500', range: [200, 3000, 100], description: 'Pull of gravity, in px/s².' },
    { name: 'depth', type: 'number', default: '4', range: [0, 8, 1], description: 'Thickness of the flying letters, in px.' },
    { name: 'burstKey', type: 'unknown', description: 'Change this to knock every letter loose from code.' },
    { name: 'onReassemble', type: '() => void', description: 'Called when the whole heading is back together.' },
    ...COMMON_PROPS,
  ],
  usage: `<ScatterReassembleHeading
  as="h1"
  text="Built for the curious"
  style={{ fontSize: 48, fontWeight: 800 }}
/>`,
  tryIt: 'Swipe the cursor quickly through the letters, or press one to blow the heading apart.',
  since: '0.4.0',
}
