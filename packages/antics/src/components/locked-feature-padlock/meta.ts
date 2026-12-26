import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'locked-feature-padlock',
  name: 'LockedFeaturePadlock',
  title: 'Padlock Jiggle',
  category: 'downtime',
  goes: ['card', 'button'],
  catalogId: 'M0492',
  description:
    'A chain and a heavy brass padlock hang across a feature that is not available yet. Click it and the lock jumps and swings while a note says how to unlock it; drag it and the chain pulls tight. When the feature is enabled the shackle pops open and the whole lot clatters off the card.',
  tags: ['locked', 'padlock', 'chain', 'physics', 'upgrade'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'keys'],
  reducedMotion: 'The lock hangs still. The note still appears, and the lock is simply gone once unlocked.',
  maxObjects: 25,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The feature. It cannot be used until it is unlocked.' },
    { name: 'unlocked', type: 'boolean', default: 'false', description: 'Set it when the feature is available: the lock opens and falls away.' },
    { name: 'reason', type: 'ReactNode', default: '"Not available yet."', description: 'Why it is locked and how it opens. Shown for a few seconds after a click.' },
    { name: 'onTry', type: '() => void', description: 'Called when someone clicks the locked feature.' },
    { name: 'onFree', type: '() => void', description: 'Called when the chain has dropped off.' },
    { name: 'size', type: 'number', default: '56', range: [32, 80, 2], description: 'Padlock size in px.' },
    { name: 'color', type: 'string', default: '"#f0b429"', description: 'Padlock colour.' },
    { name: 'chainColor', type: 'string', default: '"#aab4c5"', description: 'Chain colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<LockedFeaturePadlock unlocked={plan === 'pro'} reason="Comes with the Pro plan.">
  <ReportsCard />
</LockedFeaturePadlock>`,
  tryIt: 'Click the locked card a few times, drag the padlock about, then press "Unlock it".',
  since: '0.4.0',
}
