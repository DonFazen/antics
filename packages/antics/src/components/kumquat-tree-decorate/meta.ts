import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'kumquat-tree-decorate',
  name: 'KumquatTreeDecorate',
  title: 'Kumquat Tree Decorating',
  category: 'asian-festivals',
  goes: ['card', 'bar'],
  catalogId: 'M0106',
  description:
    'A potted kumquat tree heavy with fruit stands on your card. Drag the lucky envelopes onto it, tap one to slide out a wish, pluck a fruit and let it roll off the edge, or grab the tree and shake it until they all come down. New fruit ripens in their place.',
  tags: ['lunar-new-year', 'tet', 'kumquat', 'envelopes', 'shake'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'throw'],
  reducedMotion: 'Things stay where you put them, without swinging or rolling; picked fruit grows back at once.',
  season: { from: '01-15', to: '02-28', label: 'Lunar New Year' },
  maxObjects: 125,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or bar the tree stands on.' },
    { name: 'fruit', type: 'string', default: '"#ff9a1f"', description: 'Fruit colour.' },
    { name: 'leaves', type: 'string', default: '"#2e8b45"', description: 'Leaf colour.' },
    { name: 'pot', type: 'string', default: '"#c8242c"', description: 'Pot colour.' },
    { name: 'envelope', type: 'string', default: '"#e02a30"', description: 'Colour of the lucky envelopes.' },
    { name: 'count', type: 'number', default: '16', description: 'How many fruit it bears.', range: [0, 30, 1] },
    { name: 'envelopes', type: 'number', default: '3', description: 'How many envelopes there are; the first is hung already.', range: [0, 5, 1] },
    { name: 'wishes', type: 'string[]', default: '["Good luck","Good health","Long life"]', description: 'Wishes inside the envelopes, used in turn.' },
    { name: 'regrow', type: 'number', default: '5', description: 'Seconds a picked fruit takes to grow back.', range: [1, 20, 1] },
    ...COMMON_PROPS,
  ],
  usage: `<KumquatTreeDecorate wishes={['Good luck', 'Good health']}>
  <Card />
</KumquatTreeDecorate>`,
  tryIt: 'Grab the tree and shake it, then hang the red envelopes on it.',
  since: '0.4.0',
}
