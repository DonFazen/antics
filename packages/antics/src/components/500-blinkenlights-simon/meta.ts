import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: '500-blinkenlights-simon',
  name: 'BlinkenlightsSimon500',
  title: 'Blinkenlights Simon',
  category: 'downtime',
  catalogId: 'M0438',
  description:
    'Your 500 page becomes a server-rack faceplate whose four status lights play a repeat-the-sequence memory game. The error message and retry action sit on the same faceplate the whole time, and the moment the service is healthy the game ends and every light turns steady green.',
  tags: ['500', 'error', 'memory game', 'leds', 'server rack'],
  tech: 'dom',
  interaction: ['click', 'keys'],
  reducedMotion: 'No idle blinking or glow transitions. The game still works: lights switch on and off plainly.',
  maxObjects: 16,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The error message and the retry or home action. Always shown on the faceplate, under the lights.' },
    { name: 'healthy', type: 'boolean', default: 'false', description: 'The service is back: the game ends and every light turns steady green.' },
    { name: 'colors', type: 'string[]', default: 'green, amber, red, blue', description: 'The four light colours, for example your status colours.' },
    { name: 'okColor', type: 'string', default: '"#6ee7a0"', description: 'Colour of the small activity lights and of every light once healthy.' },
    { name: 'panel', type: 'string', default: '"#0d1017"', description: 'Faceplate colour.' },
    { name: 'onLevel', type: '(level: number) => void', description: 'Called with the length of each sequence the player repeats correctly.' },
    ...COMMON_PROPS,
  ],
  usage: `<BlinkenlightsSimon500 healthy={isHealthy}>
  <p>Something broke on our side. Your work is safe.</p>
  <button onClick={retry}>Try again</button>
</BlinkenlightsSimon500>`,
  tryIt: 'Press any light, watch the sequence, then repeat it (keys 1 to 4 work too). The outline button simulates the service recovering.',
  since: '0.2.0',
}
