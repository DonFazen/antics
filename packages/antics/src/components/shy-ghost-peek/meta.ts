import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'shy-ghost-peek',
  name: 'ShyGhostPeek',
  title: 'Shy Ghost Peek',
  category: 'holidays',
  catalogId: 'M0232',
  description:
    'Small ghosts peek out from behind a card and duck when the cursor rushes at them. Hold the cursor still and one creeps out and sneaks up on it: move and it freezes, get too close and it vanishes, stay still and it arrives and says boo.',
  tags: ['halloween', 'ghost', 'card', 'stealth', 'game'],
  tech: 'canvas',
  interaction: ['hold still', 'move'],
  reducedMotion: 'The ghosts stay peeking over the edge and do not move.',
  season: { from: '10-24', to: '10-31', label: 'Halloween' },
  maxObjects: 4,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the ghosts hide behind.' },
    { name: 'count', type: 'number', default: '2', description: 'How many ghosts, 1 to 4.' },
    { name: 'reach', type: 'number', default: '80', description: 'How far around the card they may roam, in px.' },
    { name: 'radius', type: 'number', default: '12', description: 'Corner radius of the wrapped card, so they slip behind it cleanly.' },
    { name: 'color', type: 'string', default: '"#f1f4ff"', description: 'Ghost colour.' },
    { name: 'eyes', type: 'string', default: '"#1c2233"', description: 'Eye colour.' },
    { name: 'onBoo', type: '() => void', description: 'Called when a ghost reaches the cursor and says boo.' },
    ...COMMON_PROPS,
  ],
  usage: `<ShyGhostPeek from="10-24" to="10-31">
  <Card />
</ShyGhostPeek>`,
  tryIt: 'Park the cursor near the card and keep it perfectly still: a ghost sneaks up on it. Twitch and it freezes.',
  since: '0.2.0',
}
