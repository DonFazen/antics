import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'rubber-sheet-image',
  name: 'RubberSheetImage',
  title: 'Rubber Sheet Image',
  category: 'cursor-toys',
  goes: ['card'],
  catalogId: 'M0847',
  description:
    'An image made of rubber. Pinch it anywhere and pull: it stretches towards you, the folds catch the light, and it twangs back with ripples when you let go. Pull too far and it slips out of your fingers. Works with two fingers at once on a touch screen.',
  tags: ['image', 'stretch', 'rubber', 'mesh', 'ripple'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'pinch'],
  reducedMotion: 'The image still stretches under your pointer and returns at once, without ripples.',
  maxObjects: 437,
  props: [
    { name: 'src', type: 'string', description: 'Image URL.' },
    { name: 'alt', type: 'string', description: 'Text alternative of the image.' },
    { name: 'wobble', type: 'number', default: '1', range: [0.3, 3, 0.1], description: 'Low is a tight drum, high is jelly.' },
    { name: 'stretch', type: 'number', default: '220', range: [80, 400, 10], description: 'How far it stretches before it slips, in px.' },
    { name: 'grip', type: 'number', default: '70', range: [30, 140, 5], description: 'Size of the pinch, in px.' },
    { name: 'shade', type: 'number', default: '0.6', range: [0, 1, 0.05], description: 'Strength of the light on the folds.' },
    { name: 'onSnap', type: '(pull: number) => void', description: 'Called when it is let go or slips, with how far it was stretched.' },
    ...COMMON_PROPS,
  ],
  usage: `<RubberSheetImage src="/face.jpg" alt="Our founder" style={{ width: 320, height: 220 }} />`,
  tryIt: 'Grab the picture by the nose and pull. Let go.',
  since: '0.4.0',
}
