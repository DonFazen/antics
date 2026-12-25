import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'desk-plant-growth',
  name: 'DeskPlantGrowth',
  title: 'Desk Plant Growth',
  category: 'easter-eggs',
  catalogId: 'M0954',
  description:
    'A potted plant stands on the top edge of a card and grows one leaf for each bit of activity your app reports, flowering when it is fully grown. Brush it and it sways, click it to water it when it droops, and click the pot to put it away. It never dies and never speaks.',
  tags: ['pet', 'plant', 'growth', 'streak', 'ambient'],
  tech: 'canvas',
  interaction: ['hover', 'click'],
  reducedMotion: 'Leaves appear at their final size with no sway or water drops; watering straightens a drooping plant at once.',
  maxObjects: 32,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element whose top edge the pot stands on.' },
    { name: 'growth', type: 'number', default: '0', description: 'An activity count from your app (days active, tasks done). One leaf each.' },
    { name: 'maxLeaves', type: 'number', default: '10', description: 'Leaves at full size. The plant flowers when it gets there.' },
    { name: 'thirsty', type: 'boolean', default: 'false', description: 'The plant droops (it never dies) until someone waters it.' },
    { name: 'open', type: 'boolean', description: '`false` puts the plant away, leaving a small pot. Leave undefined to let the user decide.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The user put the plant away or brought it back.' },
    { name: 'onWater', type: '() => void', description: 'The plant was watered with a click.' },
    { name: 'side', type: '"left" | "right"', default: '"right"', description: 'Which end of the top edge it stands on.' },
    { name: 'inset', type: 'number', default: '44', description: 'Distance of the pot from that end, in px.' },
    { name: 'size', type: 'number', default: '1', description: 'Scale.' },
    { name: 'color', type: 'string', default: '"#5fc98a"', description: 'Leaf colour.' },
    { name: 'potColor', type: 'string', default: '"#d9825b"', description: 'Pot colour.' },
    { name: 'accent', type: 'string', default: '"#ff9ebb"', description: 'Flower colour.' },
    { name: 'storageKey', type: 'string', description: 'Remember "put away" in localStorage under this key.' },
    ...COMMON_PROPS,
  ],
  usage: `<DeskPlantGrowth growth={daysActive} thirsty={daysAway > 14}>
  <Card />
</DeskPlantGrowth>`,
  tryIt: 'Press "Finish a task" to grow a leaf (ten makes it flower). Sweep the cursor through the leaves, click them to water it, and click the pot or press "Put away" to tuck it away.',
  since: '0.2.0',
}
