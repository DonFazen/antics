import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'bonsai-prune-widget',
  name: 'BonsaiPruneWidget',
  title: 'Bonsai Prune Widget',
  category: 'seasons',
  goes: ['card', 'bar', 'page'],
  catalogId: 'M0336',
  description:
    'A bonsai in a glazed pot stands on a card. Press on a branch, or slice right across the tree, and whatever you cut drops off in a shower of leaves. New shoots come from wherever you left off, so the shape ends up yours. Count up `work` and it bursts into blossom.',
  tags: ['bonsai', 'tree', 'prune', 'cut', 'plant', 'progress'],
  tech: 'canvas',
  interaction: ['click', 'slice'],
  reducedMotion: 'The tree is still. Cut pieces and new shoots simply go and appear.',
  maxObjects: 140,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or sidebar the bonsai stands on. Leave about 220 px above it.' },
    { name: 'size', type: 'number', default: '180', range: [90, 200, 5], description: 'Height of the tree in px.' },
    { name: 'at', type: 'number', default: '0.78', range: [0, 1, 0.01], description: 'Where the pot stands, 0 left to 1 right.' },
    { name: 'leafColor', type: 'string', default: '"#4f9a4e"', description: 'Leaf colour.' },
    { name: 'barkColor', type: 'string', default: '"#7a5638"', description: 'Bark colour.' },
    { name: 'potColor', type: 'string', default: '"#3f7f96"', description: 'Pot colour.' },
    { name: 'blossomColor', type: 'string', default: '"#ffb3c8"', description: 'Blossom colour.' },
    { name: 'regrow', type: 'number', default: '1.5', range: [0, 10, 0.5], description: 'Seconds between new shoots, 0 to stop them.' },
    { name: 'work', type: 'number', default: '0', description: 'Count of things done. Each step up makes the tree burst into new growth.' },
    { name: 'onSnip', type: '(shoots: number) => void', description: 'Called when a piece is cut off, with how many shoots went with it.' },
    ...COMMON_PROPS,
  ],
  usage: `<BonsaiPruneWidget work={tasksDone}>
  <Sidebar />
</BonsaiPruneWidget>`,
  tryIt: 'Press on a branch to snip it, or hold and slice across the whole tree. Then finish a task.',
  since: '0.4.0',
}
