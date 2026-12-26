import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'storage-blocked-cookie-jar',
  name: 'StorageBlockedCookieJar',
  title: 'Empty Cookie Jar',
  category: 'downtime',
  goes: ['card', 'page'],
  catalogId: 'M0500',
  description:
    'For when the browser blocks cookies: an empty glass jar with its lid clamped on. Throw a cookie at it and the cookie smashes into crumbs on the lid; tap the jar and it rattles. Once storage is allowed the lid flips off, cookies rain in, and the ones you throw go in too.',
  tags: ['cookies', 'storage', 'jar', 'throw', 'smash'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'keys'],
  reducedMotion: 'The jar stands still, and is simply full or empty.',
  maxObjects: 87,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your notice: what will not be remembered, and a button to carry on anyway.' },
    { name: 'blocked', type: 'boolean', default: 'true', description: 'The lid stays shut while this is true.' },
    { name: 'cookies', type: 'number', default: '9', range: [1, 14, 1], description: 'Cookies that rain in once storage is allowed.' },
    { name: 'label', type: 'string', default: '"COOKIES"', description: "Word on the jar's label." },
    { name: 'onTry', type: '() => void', description: 'Called when a cookie smashes on the blocked jar.' },
    { name: 'cookieColor', type: 'string', default: '"#d99a52"', description: 'Cookie colour.' },
    { name: 'chipColor', type: 'string', default: '"#4a2a18"', description: 'Chocolate chip colour.' },
    { name: 'lidColor', type: 'string', default: '"#e8503a"', description: 'Lid and label colour.' },
    { name: 'height', type: 'number', default: '250', range: [220, 300, 10], description: 'Height of the scene in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<StorageBlockedCookieJar blocked={!storageWorks}>
  <p>We cannot remember your theme or your cart.</p>
  <button onClick={carryOn}>Continue anyway</button>
</StorageBlockedCookieJar>`,
  tryIt: 'Throw a cookie at the jar. Then press "Allow cookies" and try again.',
  since: '0.4.0',
}
