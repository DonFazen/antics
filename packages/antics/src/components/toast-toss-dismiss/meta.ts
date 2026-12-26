import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'toast-toss-dismiss',
  name: 'ToastTossDismiss',
  title: 'Tossable Toasts',
  category: 'cursor-toys',
  goes: ['page', 'card'],
  catalogId: 'M0789',
  description:
    'Toast notifications you get rid of by throwing them. Grab one anywhere and fling it in any direction: it spins off and is gone, and the stack closes up. A half-hearted throw bounces off the edge and slides back. The close button and Escape send one flying too.',
  tags: ['toast', 'notification', 'throw', 'dismiss', 'physics'],
  tech: 'dom',
  interaction: ['drag', 'throw', 'click', 'keys'],
  reducedMotion: 'Toasts appear and disappear in place. Dragging still works.',
  maxObjects: 12,
  props: [
    { name: 'toasts', type: '{ id, title, body?, color?, icon? }[]', description: 'The toasts to show, oldest first.' },
    { name: 'onDismiss', type: '(id: string | number) => void', description: 'Take this toast out of your list. Called once it has left the screen.' },
    { name: 'children', type: 'ReactNode', description: 'The page or card the toasts sit over. Its edges are what they bounce off.' },
    { name: 'place', type: "'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'", default: "'bottom-right'", description: 'Corner they stack up in.' },
    { name: 'fixed', type: 'boolean', description: 'Pin to the window instead of the wrapped element.' },
    { name: 'background', type: 'string', default: '"#ffffff"', description: 'Colour of the card.' },
    { name: 'textColor', type: 'string', default: '"#1c2233"', description: 'Text colour.' },
    { name: 'width', type: 'number', default: '290', range: [200, 420, 10], description: 'Width of a toast in px.' },
    { name: 'escapeSpeed', type: 'number', default: '600', range: [100, 2000, 50], description: 'Speed in px/s a throw needs to get away. Slower ones bounce back.' },
    ...COMMON_PROPS,
  ],
  usage: `<ToastTossDismiss
  toasts={toasts}
  onDismiss={(id) => setToasts((all) => all.filter((t) => t.id !== id))}
>
  <App />
</ToastTossDismiss>`,
  tryIt: 'Grab a toast and throw it off the edge. Throw one gently and it comes back. Bring more in with the button.',
  since: '0.4.0',
}
