import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'live-status-neon-flicker',
  name: 'LiveStatusNeonFlicker',
  title: 'Neon Live Sign',
  category: 'wins',
  catalogId: 'M0707',
  description:
    'On launch the "Live" status badge stutters on like a neon tube, then holds a steady glow that falls softly on its neighbours. Click the lit badge to make it flicker again. It is silent.',
  tags: ['launch', 'status-badge', 'neon', 'glow', 'flicker'],
  tech: 'dom',
  interaction: ['click'],
  reducedMotion: 'The badge is simply lit or unlit, with no flicker.',
  maxObjects: 2,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The badge. It inherits the tube colour as its text colour, so draw borders and dots with `currentColor`.' },
    { name: 'on', type: 'boolean', description: 'Is it live? The tube stutters on when this is true and cools down when it turns false.' },
    { name: 'color', type: 'string', default: '"#ff4f81"', description: 'Tube colour.' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'medium'", description: 'How long it stutters and how far the glow reaches.' },
    { name: 'interactive', type: 'boolean', default: 'true', description: 'Let a click on the lit badge make it flicker again.' },
    ...COMMON_PROPS,
  ],
  usage: `<LiveStatusNeonFlicker on={release.status === 'live'}>
  <span className="badge">Live</span>
</LiveStatusNeonFlicker>`,
  tryIt: 'Press "Go live" to switch the sign on, and click the glowing badge to make the tube flicker.',
  since: '0.2.0',
}
