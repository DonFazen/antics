import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'cookie-banner-jar',
  name: 'CookieBannerJar',
  title: 'Cookie Banner Jar',
  category: 'easter-eggs',
  goes: ['page', 'bar'],
  catalogId: 'M0984',
  description:
    'A cookie banner with a biscuit jar on top. Pick the biscuits up, throw them about and drop them in while you decide. Reject sends them all hopping into the jar and shuts the lid; Accept eats one, crumbs and all. Both buttons are the same size and colour, count at once and take equally long.',
  tags: ['cookie', 'consent', 'banner', 'biscuit', 'jar', 'physics'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'throw'],
  reducedMotion: 'Biscuits stay still. Either button shows its result as one still picture, then the banner closes.',
  maxObjects: 90,
  props: [
    { name: 'title', type: 'string', default: '"Fancy a cookie?"', description: 'Heading of the banner.' },
    { name: 'text', type: 'string', default: '"We would like to count visits with cookies. The site works just as well without them."', description: 'What the cookies are for.' },
    { name: 'children', type: 'ReactNode', description: 'Your own wording, instead of title and text.' },
    { name: 'rejectLabel', type: 'string', default: '"Reject"', description: 'Text of the reject button.' },
    { name: 'acceptLabel', type: 'string', default: '"Accept"', description: 'Text of the accept button.' },
    { name: 'onChoice', type: "(choice: 'accept' | 'reject') => void", description: 'Called at once when a button is pressed. Save the choice here.' },
    { name: 'onClosed', type: '() => void', description: 'Called when the banner has gone.' },
    { name: 'count', type: 'number', default: '6', range: [1, 8, 1], description: 'Number of biscuits.' },
    { name: 'biscuitColor', type: 'string', default: '"#d99a4e"', description: 'Colour of the biscuits.' },
    { name: 'chipColor', type: 'string', default: '"#4a2a18"', description: 'Colour of the chips.' },
    { name: 'lidColor', type: 'string', default: '"#e2574c"', description: 'Colour of the lid.' },
    { name: 'buttonColor', type: 'string', default: '"#ffd166"', description: 'Colour of both buttons.' },
    { name: 'buttonTextColor', type: 'string', default: '"#2a2112"', description: 'Text colour of both buttons.' },
    ...COMMON_PROPS,
  ],
  usage: `{!consent && (
  <CookieBannerJar onChoice={(choice) => saveConsent(choice)} />
)}`,
  tryIt: 'Throw a few biscuits, then press either button. Show it again brings the banner back.',
  since: '0.4.0',
}
