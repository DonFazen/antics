import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: '404-zero-hoop',
  name: 'ZeroHoop404',
  title: 'Zero Hoop',
  category: 'downtime',
  goes: ['page'],
  catalogId: 'M0412',
  description:
    'The zero in 404 is a hoop with a net, and each link on the page has its own ball. Flick a ball through the zero and the net swishes, then the link opens; miss and it clangs off the rim and rolls back to you. They are real links, so a plain click works too.',
  tags: ['404', 'basketball', 'throw', 'links', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'keys'],
  reducedMotion: 'The hoop and balls stay still. The links work with a click.',
  maxObjects: 8,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your "page not found" message, shown under the digits.' },
    { name: 'links', type: '{ label: string; href: string }[]', default: 'Home, Search, Help', description: 'One ball per link. Three to five look best.' },
    { name: 'onScore', type: '(link) => boolean | void', description: 'Called when a ball goes through. Return false to stop it from opening the link.' },
    { name: 'size', type: 'number', default: '170', range: [110, 210, 5], description: 'Height of the digits in px. Shrinks to fit narrow pages.' },
    { name: 'color', type: 'string', default: '"#e8ecf3"', description: 'Colour of the fours.' },
    { name: 'hoopColor', type: 'string', default: '"#ff5a36"', description: 'Hoop colour.' },
    { name: 'ballColor', type: 'string', default: '"#f08a2c"', description: 'Ball colour.' },
    { name: 'netColor', type: 'string', default: '"#ffffff"', description: 'Net colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<ZeroHoop404 links={[{ label: 'Home', href: '/' }, { label: 'Docs', href: '/docs' }]}>
  <p>We could not find that page.</p>
</ZeroHoop404>`,
  tryIt: 'Flick a ball up through the zero. A plain click on it works as a normal link.',
  since: '0.4.0',
}
