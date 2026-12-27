import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'daruma-eye-goal',
  name: 'DarumaEyeGoal',
  title: 'Daruma Goal Doll',
  category: 'asian-festivals',
  goes: ['card', 'bar'],
  catalogId: 'M0088',
  description:
    'A round daruma doll with two blank eyes stands on your goal card. Tap an eye to paint it when you set the goal, and the other when you reach it: the doll leaps in a shower of gold. Shove it, tip it over or throw it and it always rolls back upright.',
  tags: ['new-year', 'goal', 'roly-poly', 'luck', 'throw'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'throw', 'keys'],
  reducedMotion: 'Stands still. Eyes still paint at once; it can be moved but does not wobble or leap.',
  season: { from: '12-26', to: '01-15', label: 'Japanese New Year' },
  maxObjects: 121,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The goal or task card the doll stands on.' },
    { name: 'eyes', type: 'number', default: '0', description: 'Eyes painted in: 0 none, 1 goal set, 2 goal reached.', range: [0, 2, 1] },
    { name: 'color', type: 'string', default: '"#d92b2b"', description: 'Colour of the doll.' },
    { name: 'gold', type: 'string', default: '"#ffcf4a"', description: 'Colour of the brushwork and confetti.' },
    { name: 'text', type: 'string', default: '"GOAL"', description: 'Word painted on the belly.' },
    { name: 'size', type: 'number', default: '104', description: 'Width of the doll, in px.', range: [60, 130, 2] },
    { name: 'position', type: 'number', default: '0.78', description: 'Where it stands along the top edge, 0 to 1.', range: [0, 1, 0.02] },
    { name: 'onEyes', type: '(eyes: 0 | 1 | 2) => void', description: 'Called when the user paints an eye, or wipes both to start again.' },
    ...COMMON_PROPS,
  ],
  usage: `<DarumaEyeGoal eyes={goal.done ? 2 : 1} onEyes={save}>
  <GoalCard />
</DarumaEyeGoal>`,
  tryIt: 'Tap both eyes to paint them in, then throw the doll about.',
  since: '0.4.0',
}
