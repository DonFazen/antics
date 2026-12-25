import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'pongal-pot-boilover',
  name: 'PongalPotBoilover',
  title: 'Pongal Pot Boil-over',
  category: 'asian-festivals',
  catalogId: 'M0034',
  description:
    'A decorated clay pot sits on the top edge of a progress bar or its card. The milk rises with your `progress` value and boils over at 100%, froth running down the pot and along the edge. Circle the cursor over the pot to stir it and settle the froth for a moment.',
  tags: ['pongal', 'harvest', 'progress', 'pot', 'stir'],
  tech: 'canvas',
  interaction: ['circle the cursor', 'watch progress'],
  reducedMotion: 'A still pot whose milk level matches the progress. No steam, bubbling or running froth.',
  season: { from: '01-13', to: '01-17', label: 'Pongal (mid-January)' },
  maxObjects: 12,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the pot sits on, such as a progress bar or the card around it.' },
    { name: 'progress', type: 'number', description: 'Progress from 0 to 1. The milk rises with it and boils over at 1.' },
    { name: 'at', type: 'number', default: '0.5', description: 'Where along the top edge the pot sits, 0 (left) to 1 (right).' },
    { name: 'clayColor', type: 'string', default: '"#b9582f"', description: 'Clay colour of the pot.' },
    { name: 'milkColor', type: 'string', default: '"#fffaf0"', description: 'Colour of the milk and froth.' },
    { name: 'drips', type: 'boolean', default: 'true', description: 'Let froth drip up to 21 px down the front of the element.' },
    { name: 'onBoilOver', type: '() => void', description: 'Called once each time the pot starts to boil over.' },
    ...COMMON_PROPS,
  ],
  usage: `<PongalPotBoilover progress={uploaded / total} from="01-13" to="01-17">
  <UploadCard />
</PongalPotBoilover>`,
  tryIt: 'Watch the milk rise with the upload and boil over at 100%, then circle the cursor over the pot to stir the froth back down.',
  since: '0.2.0',
}
