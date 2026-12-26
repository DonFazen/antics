import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'storage-full-suitcase',
  name: 'StorageFullSuitcase',
  title: 'Overstuffed Suitcase',
  category: 'downtime',
  goes: ['card', 'page'],
  catalogId: 'M0448',
  description:
    'Storage is full, so the suitcase will not close. Your biggest files are folded clothes sticking out from under the lid. Push the lid and it springs back; pull a few things out until the rest fits, squash it down and the latches snap shut. Nothing is deleted: you only get told what was left out.',
  tags: ['storage', 'quota', 'suitcase', 'squash', 'files'],
  tech: 'dom',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'The lid moves without bouncing. Taking things out and closing it still work.',
  maxObjects: 24,
  props: [
    { name: 'items', type: '{ id: string; name: string; size: number; label?: string }[]', default: 'four sample items', description: 'The biggest things in storage, drawn to scale. Three to five look best.' },
    { name: 'limit', type: 'number', default: '10', range: [4, 14, 1], description: 'How much fits before the lid can close.' },
    { name: 'unit', type: 'string', default: '"GB"', description: 'Unit after each size.' },
    { name: 'onChange', type: '(out: string[]) => void', description: 'Called with the ids lying outside the case. Ask before deleting them.' },
    { name: 'onClose', type: '() => void', description: 'Called when the latches snap shut.' },
    { name: 'color', type: 'string', default: '"#c8553d"', description: 'Suitcase colour.' },
    { name: 'itemColors', type: 'string[]', default: '["#4aa8d8","#f2b84b","#7fc29b","#e88fb0","#a78bda"]', description: 'Colours of the clothes.' },
    { name: 'metalColor', type: 'string', default: '"#e9c46a"', description: 'Colour of the latches and corners.' },
    ...COMMON_PROPS,
  ],
  usage: `<StorageFullSuitcase
  limit={10}
  items={[
    { id: 'v', name: 'Holiday videos', size: 5 },
    { id: 'b', name: 'Old backups', size: 4 },
    { id: 'p', name: 'Photos', size: 3 },
  ]}
  onChange={setLeftOut}
/>`,
  tryIt: 'Push the lid down. Then drag some clothes out from under it and squash it shut.',
  since: '0.4.0',
}
