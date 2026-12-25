import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'nineties-homepage-mode',
  name: 'NinetiesHomepageMode',
  title: 'Nineties Homepage Mode',
  category: 'easter-eggs',
  catalogId: 'M0924',
  description:
    'A faint switch hides in the bottom-right corner of whatever you wrap. Press it and the real content loads in, strip by strip, as a 1990s personal homepage: tiled starry background, centred serif text, underlined links, bevelled grey buttons, rainbow rules, a scrolling banner and a visitor counter you can click up. Links and forms keep working, and Escape returns to the present decade.',
  tags: ['retro', '1990s', 'nostalgia', 'restyle', 'hidden switch'],
  tech: 'dom',
  interaction: ['click', 'hover', 'keys'],
  reducedMotion: 'The restyle fades in instead of loading in strips, and the banner is still text instead of scrolling.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The content that gets the old-homepage treatment. Links and forms keep working.' },
    { name: 'open', type: 'boolean', description: 'Switch the mode on without finding the hidden switch, for a demo button.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The mode switched itself (hidden switch pressed, Escape).' },
    { name: 'background', type: 'string', default: '"#00003a"', description: 'Night-sky colour behind the tiled stars.' },
    { name: 'color', type: 'string', default: '"#fff"', description: 'Body text colour.' },
    { name: 'heading', type: 'string', default: '"#ffee33"', description: 'Heading and banner colour.' },
    { name: 'link', type: 'string', default: '"#3ff"', description: 'Link colour.' },
    { name: 'banner', type: 'string', default: '"Welcome to my homepage!!! …"', description: 'Text of the scrolling banner under the content. Hover pauses it.' },
    { name: 'visitors', type: 'number', default: '123', description: 'Number the visitor counter starts from.' },
    { name: 'secret', type: 'boolean', default: 'true', description: 'Show the faint hidden switch in the bottom-right corner.' },
    ...COMMON_PROPS,
  ],
  usage: `<NinetiesHomepageMode banner="Welcome to my homepage!!!">
  <article>…</article>
</NinetiesHomepageMode>`,
  tryIt: 'Click the faint "π" in the bottom-right corner of the card (or press "Dial back to 1996"). Then click the visitor counter to bump it and hover the banner to pause it. Escape, or the π again, returns to the present.',
  since: '0.2.0',
}
