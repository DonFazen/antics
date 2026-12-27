import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'retro-window-chrome',
  name: 'RetroWindowChrome',
  title: 'Retro Window Chrome',
  category: 'easter-eggs',
  goes: ['page', 'card'],
  catalogId: 'M0928',
  description:
    'Type "retro" and every card you wrapped becomes a window from an old computer, with its own heading in the title bar. Drag them about with a trail behind them, stack, minimise, maximise and close them; the taskbar and desktop icons bring them back. Shut down or press Escape and the page is as it was.',
  tags: ['retro', 'windows', 'desktop', 'secret-word', 'drag'],
  tech: 'dom',
  interaction: ['type', 'drag', 'click', 'keys'],
  reducedMotion: 'All windows work, without trails or flying title bars.',
  maxObjects: 41,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Each child becomes a window, titled by its first heading.' },
    { name: 'open', type: 'boolean', description: 'Switch it on without the secret word.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'Called when it switches itself on or off.' },
    { name: 'word', type: 'string', default: '"retro"', description: 'Secret word to type outside a text field.' },
    { name: 'desktopColor', type: 'string', default: '"#1d8080"', description: 'Colour of the desktop.' },
    { name: 'titleColor', type: 'string', default: '"#14148c"', description: 'Title bar of the window in front.' },
    { name: 'chromeColor', type: 'string', default: '"#c3c6cb"', description: 'Colour of the frames and the taskbar.' },
    { name: 'menuLabel', type: 'string', default: '"Begin"', description: 'Text of the button in the corner of the taskbar.' },
    { name: 'trails', type: 'boolean', default: 'true', description: 'Dragged windows leave a trail, as if the computer had hung.' },
    ...COMMON_PROPS,
  ],
  usage: `<RetroWindowChrome style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
  <ProfileCard />
  <StatsCard />
</RetroWindowChrome>`,
  tryIt: 'Drag a window by its title bar, then try its three buttons. Begin has the off switch.',
  since: '0.4.0',
}
