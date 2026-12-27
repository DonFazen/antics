import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'crack-ice-button',
  name: 'CrackIceButton',
  title: 'Crack Ice Button',
  category: 'seasons',
  goes: ['button', 'card'],
  catalogId: 'M0256',
  since: '0.4.0',
  description:
    'Your button is frozen under a sheet of ice with icicles hanging off it. Every click works as normal and also cracks the ice where you hit it, until the whole sheet shatters and the shards tumble down the page. Later it freezes over again.',
  tags: ['winter', 'ice', 'shatter', 'click', 'icicles'],
  tech: 'canvas',
  interaction: ['click', 'keys'],
  reducedMotion: 'Clicks still crack the ice and clear it away, without shaking or falling shards.',
  season: { from: '12-01', to: '02-28', label: 'Winter' },
  maxObjects: 180,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The button (or anything else) under the ice. Every click still reaches it.' },
    { name: 'hits', type: 'number', default: '4', range: [1, 10, 1], description: 'Clicks it takes to shatter the ice.' },
    { name: 'color', type: 'string', default: '"#a9e1ff"', description: 'Ice colour.' },
    { name: 'clear', type: 'number', default: '0.6', range: [0, 1, 0.05], description: 'How see-through the ice is.' },
    { name: 'icicles', type: 'number', default: '20', range: [0, 50, 1], description: 'Length of the icicles along the bottom, in px.' },
    { name: 'refreeze', type: 'number', default: '3', range: [0, 15, 0.5], description: 'Seconds before it freezes over again. 0 leaves it thawed.' },
    { name: 'onShatter', type: '() => void', description: 'Called when the ice shatters.' },
    ...COMMON_PROPS,
  ],
  usage: `<CrackIceButton hits={4}>
  <button onClick={save}>Save</button>
</CrackIceButton>`,
  tryIt: 'Click the frozen button a few times, in different places.',
}
