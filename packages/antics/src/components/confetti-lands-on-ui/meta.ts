import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'confetti-lands-on-ui',
  name: 'ConfettiLandsOnUi',
  title: 'Confetti That Lands',
  category: 'wins',
  catalogId: 'M0628',
  description:
    'A small burst of paper confetti leaves the thing you just finished, flutters down and comes to rest on the top edges of the real cards and buttons around it. It stays there until you sweep it off with the cursor.',
  tags: ['confetti', 'celebration', 'task-done', 'sweep', 'lands-on-ui'],
  tech: 'canvas',
  interaction: ['click', 'sweep'],
  reducedMotion: 'No flight: the pieces appear already resting on the edges, and a sweep removes them.',
  maxObjects: 160,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The UI the confetti plays on. Its top edge is always a landing surface.' },
    { name: 'trigger', type: 'number | string', description: 'Fires one burst each time this value changes (not on mount).' },
    { name: 'origin', type: 'string', description: 'CSS selector, inside the wrapper, of the element the burst leaves from. Default: the wrapper centre.' },
    { name: 'surfaces', type: 'string', description: 'CSS selector, inside the wrapper, of extra elements whose top edges catch confetti (up to 11).' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'medium'", description: 'How big the win is: 14, 34 or 64 pieces.' },
    { name: 'colors', type: 'string[]', description: 'Paper colours. Defaults to six bright colours that read on dark and light pages.' },
    ...COMMON_PROPS,
  ],
  usage: `<ConfettiLandsOnUi trigger={doneCount} origin="[data-just-done]" surfaces=".card, button">
  <TaskBoard />
</ConfettiLandsOnUi>`,
  tryIt: 'Tick a task (bigger tasks throw more), then sweep the settled confetti off the card and buttons with your cursor.',
}
