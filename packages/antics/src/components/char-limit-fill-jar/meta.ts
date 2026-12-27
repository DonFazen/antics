import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'char-limit-fill-jar',
  name: 'CharLimitFillJar',
  title: 'Character Limit Jar',
  category: 'cursor-toys',
  goes: ['input'],
  catalogId: 'M0823',
  description:
    'A character counter you can see. Every letter you type hops into a glass jar as a bead, and deleting plucks it back out. Near the limit the jar rattles, and past it new beads bounce off the heap. Pick the jar up and shake it to jumble them.',
  tags: ['input', 'textarea', 'counter', 'limit', 'jar', 'physics'],
  tech: 'canvas',
  interaction: ['type', 'drag', 'shake'],
  reducedMotion: 'Beads appear in the jar and disappear from it without moving.',
  maxObjects: 200,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your input or textarea.' },
    { name: 'max', type: 'number', default: '80', range: [10, 280, 5], description: 'The character limit. Above 160, one bead stands for a few characters.' },
    { name: 'size', type: 'number', default: '104', range: [64, 150, 2], description: 'Width of the jar, in px.' },
    { name: 'colors', type: 'string[]', default: '["#ff7a6b","#ffc24d","#59cf9b","#5fb3ff","#c593ff"]', description: 'Colours of the beads.' },
    { name: 'letterColor', type: 'string', default: '"#1d2330"', description: 'Colour of the lettering on the beads.' },
    { name: 'labelColor', type: 'string', default: '"#ffffff"', description: 'Colour of the paper label.' },
    { name: 'warnColor', type: 'string', default: '"#ff6b5e"', description: 'Label colour close to the limit and beyond.' },
    ...COMMON_PROPS,
  ],
  usage: `<CharLimitFillJar max={160}>
  <textarea name="bio" aria-label="Bio" />
</CharLimitFillJar>`,
  tryIt: 'Type and delete in the box, then grab the jar and give it a good shake.',
  since: '0.4.0',
}
