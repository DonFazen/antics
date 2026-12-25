import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'dreidel-spin-picker',
  name: 'DreidelSpinPicker',
  title: 'Dreidel Spin Picker',
  category: 'holidays',
  catalogId: 'M0140',
  description:
    'A dreidel rests on the top edge of a card. Flick or press it and it spins, wanders along the edge, bumps off the corners, wobbles and topples to show one of its four faces. Give it your own labels and it is a four-way random picker.',
  tags: ['hanukkah', 'dreidel', 'spin', 'random-picker', 'game'],
  tech: 'canvas',
  interaction: ['flick', 'press'],
  reducedMotion: 'No spinning. A press lays the dreidel down on a random face straight away.',
  season: { from: '12-04', to: '12-12', label: 'Hanukkah (dates move each year)' },
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or panel whose top edge the dreidel spins along.' },
    { name: 'labels', type: '[string, string, string, string]', default: '["נ", "ג", "ה", "ש"]', description: 'What is written on the four faces. Keep them short.' },
    { name: 'spin', type: 'number', description: 'Change this number to spin the dreidel from your own code.' },
    { name: 'onLand', type: '(index: number, label: string) => void', description: 'Called when it topples, with the face that ended up showing.' },
    { name: 'color', type: 'string', default: '"#3f7fe0"', description: 'Body colour.' },
    { name: 'accent', type: 'string', default: '"#f7d774"', description: 'Colour of the letters and the stem.' },
    ...COMMON_PROPS,
  ],
  usage: `<DreidelSpinPicker from="12-04" to="12-12" onLand={(i, label) => setPick(label)}>
  <Card />
</DreidelSpinPicker>`,
  tryIt: 'Swipe the cursor quickly through the dreidel, or press it, and see which letter it lands on. The button spins it too.',
  since: '0.2.0',
}
