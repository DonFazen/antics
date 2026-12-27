import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'dragon-dance-pearl',
  name: 'DragonDancePearl',
  title: 'Dragon Dance Pearl Chase',
  category: 'asian-festivals',
  goes: ['card', 'input', 'bar'],
  catalogId: 'M0059',
  description:
    'Your cursor carries a glowing pearl and a long dragon on poles chases it, threading in front of the card and then behind it. Hold still and it coils round the pearl. Click to toss the pearl: the dragon leaps, swallows it, and the glow runs down its body to the tail.',
  tags: ['lunar-new-year', 'dragon', 'chase', 'cursor', 'pearl'],
  tech: 'canvas',
  interaction: ['hover', 'click', 'drag'],
  reducedMotion: 'The dragon lies still over the card edge. Pressing lights up its whole body.',
  season: { from: '01-15', to: '02-28', label: 'Lunar New Year' },
  maxObjects: 141,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the dragon weaves through.' },
    { name: 'color', type: 'string', default: '"#e3342b"', description: 'Colour of the dragon.' },
    { name: 'trim', type: 'string', default: '"#ffc933"', description: 'Colour of the fins, mane and horns.' },
    { name: 'pearl', type: 'string', default: '"#7ff0ff"', description: 'Glow of the pearl.' },
    { name: 'segments', type: 'number', default: '28', description: 'Body sections; more makes it longer.', range: [8, 40, 1] },
    { name: 'size', type: 'number', default: '26', description: 'Thickness of the body, in px.', range: [16, 36, 1] },
    { name: 'speed', type: 'number', default: '520', description: 'Top speed, in px per second.', range: [200, 900, 10] },
    { name: 'poles', type: 'boolean', default: 'true', description: 'Show the dancers\' poles.' },
    { name: 'onCatch', type: '() => void', description: 'Called when the dragon catches a tossed pearl.' },
    ...COMMON_PROPS,
  ],
  usage: `<DragonDancePearl>
  <Card />
</DragonDancePearl>`,
  tryIt: 'Lead the dragon in and out of the card with the cursor, then click to toss the pearl.',
  since: '0.4.0',
}
