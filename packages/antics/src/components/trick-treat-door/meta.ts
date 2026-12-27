import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'trick-treat-door',
  name: 'TrickTreatDoor',
  title: 'Trick or Treat Door',
  category: 'holidays',
  goes: ['button', 'card', 'page'],
  catalogId: 'M0233',
  since: '0.4.0',
  description:
    'A little front door with a brass knocker and a pumpkin bucket beside it. Knock and it swings open: sweets fly into the bucket, or a ghost or a cloud of bats comes out instead. Keep knocking to fill the bucket, then press it to tip the sweets out.',
  tags: ['halloween', 'door', 'sweets', 'surprise', 'click'],
  tech: 'dom',
  interaction: ['click', 'keys'],
  reducedMotion: 'The door opens at once and sweets appear in the bucket without flying. Tricks do nothing but open the door.',
  season: { from: '10-20', to: '11-02', label: 'Halloween' },
  maxObjects: 88,
  props: [
    { name: 'children', type: 'ReactNode', default: '"Trick or treat"', description: 'Sign over the door.' },
    { name: 'size', type: 'number', default: '120', range: [80, 170, 5], description: 'Door width in px.' },
    { name: 'doorColor', type: 'string', default: '"#7a3fa0"', description: 'Door colour.' },
    { name: 'bucketColor', type: 'string', default: '"#ff8a24"', description: 'Colour of the pumpkin bucket.' },
    { name: 'candyColors', type: 'string[]', default: '["#ff4f79","#ffd23f","#3ecf8e","#4cc3ff","#b47cff"]', description: 'Sweet wrapper colours.' },
    { name: 'trickChance', type: 'number', default: '0.3', range: [0, 1, 0.05], description: 'Chance of a trick instead of a treat. The first knock is always a treat.' },
    { name: 'handful', type: 'number', default: '3', range: [1, 12, 1], description: 'Sweets handed out at each knock.' },
    { name: 'onKnock', type: '(got: "treat" | "trick", sweets: number) => void', description: 'Called for each knock with what came out and how many sweets are in the bucket.' },
    ...COMMON_PROPS,
  ],
  usage: `<TrickTreatDoor onKnock={(got) => track(got)}>Surprise me</TrickTreatDoor>`,
  tryIt: 'Knock on the door a few times. Press the bucket to tip the sweets out.',
}
