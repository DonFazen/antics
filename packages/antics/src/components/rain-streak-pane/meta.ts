import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'rain-streak-pane',
  name: 'RainStreakPane',
  title: 'Rain Streak Pane',
  category: 'seasons',
  goes: ['card', 'page'],
  catalogId: 'M0292',
  since: '0.4.0',
  description:
    'Raindrops bead on your card as if it were a window, merge, and run down in streaks. Wipe across and the drops gather in front of your finger, then pour down as one fat rivulet. Knock on the glass and every drop nearby lets go at once.',
  tags: ['autumn', 'rain', 'window', 'water', 'wipe'],
  tech: 'canvas',
  interaction: ['hover', 'swipe', 'click'],
  reducedMotion: 'Still beads on the glass. Wiping and knocking clear them without movement.',
  season: { from: '10-01', to: '11-30', label: 'Rainy season' },
  maxObjects: 241,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card seen through the wet glass.' },
    { name: 'rain', type: 'number', default: '1', description: 'How hard it rains. 0 for dry.', range: [0, 3, 0.25] },
    { name: 'size', type: 'number', default: '1', description: 'Size of the drops.', range: [0.5, 2, 0.1] },
    { name: 'finger', type: 'number', default: '36', description: 'Width of your finger on the glass in px.', range: [12, 64, 2] },
    { name: 'color', type: 'string', default: '"#a9d4ff"', description: 'Tint of the drops.' },
    { name: 'radius', type: 'number', default: '14', description: 'Corner radius of the pane in px.', range: [0, 40, 1] },
    ...COMMON_PROPS,
  ],
  usage: `<RainStreakPane rain={1}>
  <Card />
</RainStreakPane>`,
  tryIt: 'Wipe across the glass to gather the drops, then click to knock on it.',
}
