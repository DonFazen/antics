import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'dropdown-page-terminal',
  name: 'DropdownPageTerminal',
  title: 'Drop-Down Page Terminal',
  category: 'easter-eggs',
  goes: ['page'],
  catalogId: 'M0935',
  description:
    'A console on a pull cord. Tug the ring or press the backtick key and it drops over the page it is made of: "ls" lists the real sections, "cat" reads one out, "open" presses a real button, and "rm" makes a section swing and fall right off the page. "undo" puts it back, and closing restores everything.',
  tags: ['terminal', 'console', 'hotkey', 'commands', 'hidden'],
  tech: 'dom',
  interaction: ['drag', 'click', 'type', 'keys'],
  reducedMotion: 'The console appears at once, and removed sections vanish and return without falling.',
  maxObjects: 120,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The page the commands work on.' },
    { name: 'open', type: 'boolean', description: 'Drop it down or roll it up from code.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'Called when it opens or closes.' },
    { name: 'hotkey', type: 'string', default: '"`"', description: 'Key that drops it.' },
    { name: 'onNavigate', type: '(path: string) => void', description: 'Called by "cd". Hand it to your router.' },
    { name: 'selector', type: 'string', description: 'What counts as a section. Name one with data-section.' },
    { name: 'greeting', type: 'string', default: '"You are inside the page. Mind the wires."', description: 'First line in the console.' },
    { name: 'textColor', type: 'string', default: '"#8dffb0"', description: 'Text colour.' },
    { name: 'screenColor', type: 'string', default: '"#07130d"', description: 'Background colour.' },
    { name: 'height', type: 'number', default: '68', range: [45, 100, 1], description: 'Height when open, in percent of the page.' },
    { name: 'handle', type: 'boolean', default: 'true', description: 'Show the ring that hangs from the top edge.' },
    ...COMMON_PROPS,
  ],
  usage: `<DropdownPageTerminal onNavigate={(path) => router.push(path)}>
  <Page />
</DropdownPageTerminal>`,
  tryIt: 'Pull the ring down, press "ls", then the "rm" command and watch the page.',
  since: '0.4.0',
}
