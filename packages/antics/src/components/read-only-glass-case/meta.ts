import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'read-only-glass-case',
  name: 'ReadOnlyGlassCase',
  title: 'Glass Case Mode',
  category: 'downtime',
  catalogId: 'M0393',
  description:
    'A read-only form or editor sits behind a pane of glass. Clicking or typing taps the glass: a ripple spreads, the pane shivers and a fingerprint stays behind and fades, while the glare follows your pointer. A plain label says when editing returns, and the pane lifts away when it does.',
  tags: ['read-only', 'glass', 'tap', 'fingerprint', 'maintenance'],
  tech: 'canvas',
  interaction: ['click', 'type', 'hover'],
  reducedMotion: 'A still pane. Taps leave a faint print with no ripple, and the pane disappears at once when unlocked.',
  maxObjects: 12,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The region that is read-only for now. It keeps focus, selection and scrolling.' },
    { name: 'locked', type: 'boolean', default: 'true', description: 'Read-only state. The pane lifts away when this turns false.' },
    { name: 'label', type: 'ReactNode', default: '"Read-only for now"', description: 'Plain label under the case saying why and until when. Visible the whole time it is locked.' },
    { name: 'color', type: 'string', default: '"#dbe9ff"', description: 'Glass, glare and smudge colour. Pass a dark blue-grey on light pages.' },
    { name: 'radius', type: 'number', default: '12', description: 'Corner radius of the pane, in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<ReadOnlyGlassCase locked={readOnly} label="Read-only during the upgrade. Editing returns at 14:30.">
  <ProfileForm readOnly={readOnly} />
</ReadOnlyGlassCase>`,
  tryIt: 'Click anywhere on the form, or focus a field and type, to tap the glass and leave fingerprints. The button simulates write access coming back.',
  since: '0.2.0',
}
