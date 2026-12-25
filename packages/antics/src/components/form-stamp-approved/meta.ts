import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'form-stamp-approved',
  name: 'FormStampApproved',
  title: 'Approved Stamp',
  category: 'wins',
  catalogId: 'M0643',
  description:
    'A rubber stamp thuds onto the submitted form with a small card shake and a patchy ink impression that is different every time. There is ink for two more: click a bare part of the card to stamp it there, a little drier each time.',
  tags: ['signup', 'form', 'stamp', 'ink', 'submit'],
  tech: 'svg',
  interaction: ['click'],
  reducedMotion: 'The impression simply appears: no drop and no card shake.',
  maxObjects: 3,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The submitted form or card that gets stamped. It keeps every click and keystroke.' },
    { name: 'stamped', type: 'boolean', default: 'false', description: 'Show the stamp. Turning it on thuds a fresh impression onto the card; turning it off clears the ink.' },
    { name: 'trigger', type: 'number | string', description: 'While stamped, changing this value clears the card and stamps it again.' },
    { name: 'text', type: 'string', default: '"APPROVED"', description: 'The word on the stamp.' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'medium'", description: 'A soft press, a thud with a small card shake, or a slam.' },
    { name: 'at', type: '[number, number]', default: '[0.7, 0.5]', description: 'Where the first impression lands, as fractions of the card.' },
    { name: 'color', type: 'string', default: '"#f0505a"', description: 'Ink colour.' },
    { name: 'size', type: 'number', default: '20', description: 'Letter size in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<FormStampApproved stamped={submitted} text="WELCOME">
  <SignupForm />
</FormStampApproved>`,
  tryIt: 'Click a bare part of the card to stamp it twice more before the ink runs dry, then press Sign up for a fresh stamp.',
  since: '0.2.0',
}
