import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'balloon-hold-button',
  name: 'BalloonHoldButton',
  title: 'Balloon Hold Button',
  category: 'cursor-toys',
  goes: ['button'],
  catalogId: 'M0795',
  description:
    'Hold to confirm, by blowing up a balloon. The button swells while you hold it, strains, and bursts into shreds at full size: confirmed. Let go early and the air rushes out, sputtering it back to where it was. Holding Space or Enter works just the same.',
  tags: ['button', 'hold', 'confirm', 'balloon', 'burst'],
  tech: 'canvas',
  interaction: ['hold', 'keys'],
  reducedMotion: 'The button fills up from the left while held instead of swelling, and confirms without the burst.',
  maxObjects: 95,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Label of the button.' },
    { name: 'onConfirm', type: '() => void', description: 'Held all the way: the action is confirmed.' },
    { name: 'onCancel', type: '(progress: number) => void', description: 'Let go too early.' },
    { name: 'doneLabel', type: 'ReactNode', default: "'Done'", description: 'Label for a moment after it has burst.' },
    { name: 'color', type: 'string', default: '"#ff4f6d"', description: 'Balloon colour.' },
    { name: 'textColor', type: 'string', default: '"#ffffff"', description: 'Label colour.' },
    { name: 'duration', type: 'number', default: '1.6', range: [0.4, 5, 0.1], description: 'Seconds of holding to confirm.' },
    { name: 'fullSize', type: 'number', default: '190', range: [110, 280, 5], description: 'Diameter of the full balloon in px.' },
    { name: 'disabled', type: 'boolean', description: 'Cannot be pressed.' },
    ...COMMON_PROPS,
  ],
  usage: `<BalloonHoldButton onConfirm={emptyBin} doneLabel="Bin emptied">
  Hold to empty bin
</BalloonHoldButton>`,
  tryIt: 'Hold the button until the balloon bursts. Then hold it again and let go halfway.',
  since: '0.4.0',
}
