import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: '404-tearoff-poster',
  name: 'TearoffPoster404',
  title: 'Tear-off Missing Poster',
  category: 'downtime',
  goes: ['page'],
  catalogId: 'M0415',
  description:
    'A "missing" poster for the page that is not there, pinned up with a fringe of tear-off tabs. Pull a tab and the paper rips across and comes away in your hand, the poster swings on its pin, and when you let go the tab flutters down and its link opens. A plain click on a tab works too.',
  tags: ['404', 'poster', 'paper', 'tear', 'links'],
  tech: 'dom',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'The poster hangs still. Tabs still tear off and open, without the flutter.',
  maxObjects: 24,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your own picture, instead of the lost page.' },
    { name: 'tabs', type: '{ label: string; href: string }[]', default: 'Home, Search, Help, Contact', description: 'The tear-off links. Four to seven fit well.' },
    { name: 'heading', type: 'string', default: '"MISSING"', description: 'Big word at the top.' },
    { name: 'text', type: 'string', default: '"Last seen at this address. Answers to “404”."', description: 'Line under the picture.' },
    { name: 'onTear', type: '(tab) => boolean | void', description: 'Called when a tab has been torn off. Return false to stop it from opening the link.' },
    { name: 'width', type: 'number', default: '250', range: [200, 320, 10], description: 'Poster width in px.' },
    { name: 'paperColor', type: 'string', default: '"#fbf3dc"', description: 'Paper colour.' },
    { name: 'inkColor', type: 'string', default: '"#2a2430"', description: 'Ink colour.' },
    { name: 'pinColor', type: 'string', default: '"#e8413c"', description: 'Pin colour.' },
    { name: 'regrow', type: 'number', default: '4000', range: [500, 10000, 500], description: 'Milliseconds before a torn tab grows back.' },
    ...COMMON_PROPS,
  ],
  usage: `<TearoffPoster404
  tabs={[
    { label: 'Home', href: '/' },
    { label: 'Docs', href: '/docs' },
    { label: 'Blog', href: '/blog' },
  ]}
/>`,
  tryIt: 'Pull a tab at the bottom of the poster until it rips off, then let it go.',
  since: '0.4.0',
}
