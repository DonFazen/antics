import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'maintenance-flap-board',
  name: 'MaintenanceFlapBoard',
  title: 'Split-flap ETA',
  category: 'downtime',
  catalogId: 'M0399',
  description:
    'Your maintenance page shows its return time on a split-flap board. Click or swipe the flaps to send them spinning; they always clatter back to the real text. When the service is back the board flips to OPEN and the whole board becomes the button into the app.',
  tags: ['maintenance', 'split-flap', 'eta', 'status', 'click'],
  tech: 'dom',
  interaction: ['click', 'swipe', 'keys'],
  reducedMotion: 'Flaps do not spin. The text changes in place.',
  maxObjects: 24,
  props: [
    { name: 'text', type: 'string', description: 'What the board shows while the service is down, for example "BACK 14:30".' },
    { name: 'open', type: 'boolean', default: 'false', description: 'The service is back: flip to `openText` and become the way in.' },
    { name: 'openText', type: 'string', default: '"OPEN"', description: 'Shown once `open` is true.' },
    { name: 'href', type: 'string', description: 'Where pressing the open board goes.' },
    { name: 'onEnter', type: '() => void', description: 'Called when the open board is pressed.' },
    { name: 'cells', type: 'number', description: 'Number of flaps. Defaults to fit the longer of `text` and `openText`.' },
    { name: 'size', type: 'number', default: '30', description: 'Letter size in px.' },
    { name: 'color', type: 'string', default: '"#f3efe2"', description: 'Letter colour.' },
    { name: 'background', type: 'string', default: '"#232836"', description: 'Flap colour.' },
    { name: 'openColor', type: 'string', default: '"#6ee7a0"', description: 'Letter and glow colour once open.' },
    ...COMMON_PROPS,
  ],
  usage: `<MaintenanceFlapBoard text="BACK 14:30" open={healthy} href="/app" />`,
  tryIt: 'Click a flap, or press and swipe across the board, and watch it clatter back. The button under it simulates the service coming back.',
}
