import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'navbar-pet-creature',
  name: 'NavbarPetCreature',
  title: 'Navbar Pet Creature',
  category: 'easter-eggs',
  catalogId: 'M0952',
  description:
    'A small sprout-headed creature lives on the top edge of your navbar. It wanders, trots after the cursor, purrs out hearts when petted, hops when clicked and nods off when left alone; your app sets its mood and can make it dance for a win.',
  tags: ['pet', 'mascot', 'navbar', 'cursor', 'ambient'],
  tech: 'canvas',
  interaction: ['hover', 'click', 'move'],
  reducedMotion: 'Sits still in one place; only its eyes follow the cursor and its face changes with mood and petting.',
  maxObjects: 10,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element whose top edge it lives on.' },
    {
      name: 'mood',
      type: '"calm" | "happy" | "sleepy" | "worried"',
      default: '"calm"',
      description: 'Set by your app: happy after a win, sleepy at night, worried after an error.',
    },
    { name: 'cheer', type: 'number', default: '0', description: 'Change the value (count up) to make it do a victory dance once.' },
    { name: 'size', type: 'number', default: '24', description: 'Body height in px.' },
    { name: 'color', type: 'string', default: '"#8be0b0"', description: 'Body colour.' },
    { name: 'accent', type: 'string', default: '"#ffd166"', description: 'Antenna bobble and sparkle colour.' },
    { name: 'onPet', type: '() => void', description: 'The pointer started petting it.' },
    ...COMMON_PROPS,
  ],
  usage: `<NavbarPetCreature mood={isNight ? 'sleepy' : 'calm'} cheer={tasksDone}>
  <Navbar />
</NavbarPetCreature>`,
  tryIt: 'Move the cursor along the navbar and it trots after you. Hover it to pet it, click it to make it hop, and use the buttons to change its mood or cheer.',
}
