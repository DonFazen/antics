import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'rare-badge-holo-tilt',
  name: 'RareBadgeHoloTilt',
  title: 'Holographic Badge Tilt',
  category: 'wins',
  catalogId: 'M0681',
  description:
    'A foil sheen for achievement badges. It sweeps across once when the badge is unlocked; after that the badge tilts toward the cursor and the foil band and glare follow it. Rarer tiers get stronger foil and glitter.',
  tags: ['badge', 'achievement', 'foil', 'holographic', 'tilt'],
  tech: 'dom',
  interaction: ['hover'],
  reducedMotion: 'No unlock sweep and no tilt; the foil only shifts under the cursor.',
  maxObjects: 2,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The badge. It keeps every click.' },
    { name: 'unlocked', type: 'boolean', default: 'true', description: 'Whether the badge is earned. Locked badges are grey with no foil; unlocking plays one sweep.' },
    { name: 'trigger', type: 'number | string', description: 'Changing this value replays the unlock sweep.' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'medium'", description: 'Rarity: a faint sheen, a clear foil band with glare, or strong foil with glitter.' },
    { name: 'radius', type: 'number | string', default: '"50%"', description: 'Corner radius of the badge, so the foil follows its shape.' },
    { name: 'colors', type: '[string, string, string]', default: 'cyan, pink, yellow', description: 'The three colours of the foil band.' },
    ...COMMON_PROPS,
  ],
  usage: `<RareBadgeHoloTilt unlocked={earned} intensity="high">
  <img src={badge.src} alt={badge.name} width={72} height={72} />
</RareBadgeHoloTilt>`,
  tryIt: 'Press "Unlock legendary" for the foil sweep, then move the cursor over each badge to tilt it. Rarer badges shine harder.',
  since: '0.2.0',
}
