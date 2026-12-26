import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'dropzone-hungry-mouth',
  name: 'DropzoneHungryMouth',
  title: 'Hungry Dropzone',
  category: 'waiting',
  goes: ['card', 'input'],
  catalogId: 'M0540',
  description:
    'A file dropzone with a face. Its eyes follow you, and its mouth opens wide when you drag a file near. Drop one in and it chomps for as long as the real upload takes, then swallows, burps and goes back to waiting. Tickle it with the pointer and it laughs. Clicking it opens the normal file picker.',
  tags: ['upload', 'dropzone', 'monster', 'file', 'drag and drop'],
  tech: 'canvas',
  interaction: ['drop', 'click', 'hover', 'tickle', 'keys'],
  reducedMotion: 'A still face. The mouth is open while a file is over it and closed while it eats.',
  maxObjects: 40,
  props: [
    { name: 'value', type: 'number', description: 'Real upload progress, 0 to 1. Leave out while nothing is uploading.' },
    { name: 'onFiles', type: '(files: File[]) => void', description: 'Called with the files that were dropped or picked.' },
    { name: 'onDrop', type: '(e: DragEvent) => void', description: 'Called on every drop, for things that are not files, such as an item dragged from your own page.' },
    { name: 'children', type: 'ReactNode', description: 'Text under the mouth, such as "Drop a file here".' },
    { name: 'height', type: 'number', default: '250', range: [180, 360, 5], description: 'Height in px.' },
    { name: 'color', type: 'string', default: '"#8b6cff"', description: 'Colour of the face.' },
    { name: 'tongueColor', type: 'string', default: '"#ff6f91"', description: 'Colour of the tongue and cheeks.' },
    { name: 'teeth', type: 'number', default: '6', range: [0, 10, 1], description: 'How many upper teeth, 0 to 10.' },
    { name: 'accept', type: 'string', description: 'File types for the picker, as on a file input.' },
    { name: 'multiple', type: 'boolean', default: 'false', description: 'Allow several files at once.' },
    { name: 'label', type: 'string', default: '"Upload a file"', description: 'Accessible name of the file input and the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<DropzoneHungryMouth value={progress} onFiles={(files) => upload(files[0])}>
  Drop a file in my mouth, or click to choose one
</DropzoneHungryMouth>`,
  tryIt: 'Drag one of the files into the mouth, or rub the face to tickle it.',
  since: '0.4.0',
}
