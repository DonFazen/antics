import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'sakura-branch-shake',
  name: 'SakuraBranchShake',
  title: 'Sakura Branch Shake',
  category: 'asian-festivals',
  goes: ['card', 'input', 'bar'],
  catalogId: 'M0080',
  description:
    'A cherry branch in flower reaches out from behind the corner of a card. Grab it and shake: the wood bends and whips, the petals come off in a blizzard and drift down over the card. Left alone, it buds and flowers again.',
  tags: ['spring', 'sakura', 'petals', 'branch', 'shake'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'hover'],
  reducedMotion: 'The branch bends in your hand but does not spring or drop petals; letting go strips it and it flowers again at once.',
  season: { from: '03-20', to: '04-20', label: 'Cherry blossom season' },
  maxObjects: 300,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the branch grows behind.' },
    { name: 'corner', type: '\'left\' | \'right\'', default: '\'right\'', description: 'Which top corner it grows from.' },
    { name: 'color', type: 'string', default: '"#ffb7d0"', description: 'Petal colour.' },
    { name: 'bark', type: 'string', default: '"#5b3a33"', description: 'Bark colour.' },
    { name: 'blossoms', type: 'number', default: '54', description: 'How many blossoms it carries.', range: [5, 80, 1] },
    { name: 'reach', type: 'number', default: '270', description: 'Length of the branch, in px.', range: [120, 360, 5] },
    { name: 'regrow', type: 'number', default: '6', description: 'Seconds a bare branch takes to flower again.', range: [1, 20, 1] },
    ...COMMON_PROPS,
  ],
  usage: `<SakuraBranchShake corner="right">
  <Card />
</SakuraBranchShake>`,
  tryIt: 'Grab the branch and shake it hard.',
  since: '0.4.0',
}
