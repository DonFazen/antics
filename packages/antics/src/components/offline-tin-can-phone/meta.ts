import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'offline-tin-can-phone',
  name: 'OfflineTinCanPhone',
  title: 'Tin Can Phone',
  category: 'downtime',
  goes: ['card', 'page'],
  catalogId: 'M0379',
  description:
    'Two tin cans on a string sit under your offline message. Tap a can to shout, or pluck the string: the letters ride the wave across and tumble out of the far can into a heap. Each shout can check the connection, and once it is back an answer comes down the line.',
  tags: ['offline', 'tin can', 'string', 'wave', 'letters', 'retry'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'keys'],
  reducedMotion: 'The string stays still and the letters appear in a heap by the far can.',
  maxObjects: 38,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your offline message, shown above the phone.' },
    { name: 'online', type: 'boolean', default: 'false', description: 'Set it when the connection is back: the reply comes down the string.' },
    { name: 'onCheck', type: '() => void', description: 'Called when someone shouts or plucks. Check the connection here.' },
    { name: 'throttle', type: 'number', default: '2000', range: [0, 10000, 500], description: 'Shortest time between two checks, in ms.' },
    { name: 'shout', type: 'string', default: '"HELLO?"', description: 'What you shout.' },
    { name: 'reply', type: 'string', default: '"HI THERE!"', description: 'What comes back once online.' },
    { name: 'canColor', type: 'string', default: '"#e8503a"', description: 'Label colour of the cans.' },
    { name: 'stringColor', type: 'string', default: '"#e7cfa3"', description: 'String colour.' },
    { name: 'letterColors', type: 'string[]', default: '["#ffd166","#ff7a90","#5ee0c0","#7ab8ff","#c59bff"]', description: 'Colours of the letters.' },
    { name: 'height', type: 'number', default: '190', range: [150, 240, 10], description: 'Room for the phone, in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<OfflineTinCanPhone online={isOnline} onCheck={checkConnection}>
  <OfflineCard />
</OfflineTinCanPhone>`,
  tryIt: 'Tap the left can to shout, or pull the string and let go. Then press "Bring the network back" for an answer.',
  since: '0.4.0',
}
