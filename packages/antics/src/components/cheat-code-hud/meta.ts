import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'cheat-code-hud',
  name: 'CheatCodeHud',
  title: 'Cheat Code HUD',
  category: 'easter-eggs',
  catalogId: 'M0876',
  description:
    'A secret key sequence slides an arcade HUD out from the top edge of whatever you wrap. Every real button and link clicked inside pops out points, quick clicks build a combo, and three pixel hearts burn down as the combo fuse.',
  tags: ['cheat code', 'arcade', 'score', 'combo', 'keyboard'],
  tech: 'canvas',
  interaction: ['keys', 'click'],
  reducedMotion: 'The HUD appears without sliding and the score updates in place; no floating points or sparks.',
  maxObjects: 60,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the cheat applies to. Its buttons and links score points.' },
    {
      name: 'sequence',
      type: 'string[]',
      default: '↑ ↑ ↓ ↓ ← → ← → b a',
      description: 'Keys to press, as KeyboardEvent.key values. Keys typed into fields are ignored.',
    },
    { name: 'open', type: 'boolean', description: 'Show the HUD without the code, for a toggle or a demo button.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The HUD opened or closed itself (code entered, Escape pressed).' },
    { name: 'onUnlock', type: '() => void', description: 'The code was entered correctly.' },
    { name: 'onScore', type: '(score: number, combo: number) => void', description: 'A click scored.' },
    { name: 'targets', type: 'string', default: '"a, button, [role=button], summary"', description: 'Selector for the elements that score.' },
    { name: 'placement', type: '"above" | "inside"', default: '"above"', description: 'Dock the HUD on top of the upper edge, or inside it (for page-sized areas).' },
    { name: 'accent', type: 'string', default: '"#ffd23f"', description: 'Label and frame colour.' },
    { name: 'heartColor', type: 'string', default: '"#ff4d6d"', description: 'Heart colour.' },
    { name: 'color', type: 'string', default: '"#f2f5fb"', description: 'Digit colour.' },
    { name: 'background', type: 'string', default: '"rgba(16,20,31,.95)"', description: 'HUD panel colour.' },
    { name: 'storageKey', type: 'string', description: 'Keep the high score in localStorage under this key.' },
    ...COMMON_PROPS,
  ],
  usage: `<CheatCodeHud onUnlock={() => console.log('cheats on')}>
  <AppShell />
</CheatCodeHud>`,
  tryIt: 'Press ↑ ↑ ↓ ↓ ← → ← → B A (or the "Enter the code" button), then click the buttons and links quickly to build a combo. Escape puts the HUD away.',
}
