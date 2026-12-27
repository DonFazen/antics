import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'drum-pad-buttons',
  name: 'DrumPadButtons',
  title: 'Drum Pad Buttons',
  category: 'cursor-toys',
  goes: ['button'],
  catalogId: 'M0852',
  description:
    'A group of buttons that is a drum machine. Every rubber pad has its own drum and a light that bursts from where you hit it. Press Beat and a groove starts; whatever you tap joins in on time and keeps coming round. Each button still runs its own click handler.',
  tags: ['buttons', 'drums', 'music', 'instrument', 'sound', 'beat'],
  tech: 'dom',
  interaction: ['click', 'tap', 'keys'],
  reducedMotion: 'Pads light up and sound when hit, without the dip or the burst.',
  maxObjects: 32,
  props: [
    { name: 'pads', type: '{ label, voice, onClick? }[]', description: 'The buttons. Voices: kick, snare, hat, clap, tom, rim, cowbell, crash.' },
    { name: 'colors', type: 'string[]', default: '["#ff4d6d","#ff9f1c","#ffe14d","#3ddc97","#2ec4ff","#7c8cff","#d16bff","#ffffff"]', description: 'Light under each pad.' },
    { name: 'bodyColor', type: 'string', default: '"#262a35"', description: 'Colour of the box.' },
    { name: 'columns', type: 'number', default: '4', range: [3, 8, 1], description: 'Pads in a row.' },
    { name: 'bpm', type: 'number', default: '104', range: [60, 180, 2], description: 'Speed of the beat, in beats a minute.' },
    { name: 'volume', type: 'number', default: '0.5', range: [0, 1, 0.05], description: 'Loudness.' },
    { name: 'beat', type: 'boolean', default: 'true', description: 'Show the Beat button.' },
    { name: 'onHit', type: '(index: number, byHand: boolean) => void', description: 'Called for every hit, by hand or by the beat.' },
    ...COMMON_PROPS,
  ],
  usage: `<DrumPadButtons
  columns={3}
  pads={[
    { label: 'Save', voice: 'kick', onClick: save },
    { label: 'Share', voice: 'snare', onClick: share },
    { label: 'Undo', voice: 'hat', onClick: undo },
  ]}
/>`,
  tryIt: 'Tap the pads, then press Beat and tap along. Keys 1 to 8 work once a pad has focus.',
  since: '0.4.0',
}
