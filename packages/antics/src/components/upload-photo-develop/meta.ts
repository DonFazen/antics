import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'upload-photo-develop',
  name: 'UploadPhotoDevelop',
  title: 'Developing Thumbnail',
  category: 'waiting',
  goes: ['card'],
  catalogId: 'M0544',
  description:
    'An uploading photo lies in a darkroom tray and develops: blank paper at first, then clearer with every byte sent. Slide the print about in the liquid, stir up ripples or rock the tray. At 100% the print is lifted out, dripping and fully sharp, and is simply your thumbnail.',
  tags: ['upload', 'photo', 'darkroom', 'ripples', 'image'],
  tech: 'canvas',
  interaction: ['drag', 'hover', 'fling', 'keys'],
  reducedMotion: 'A still tray. The picture still clears with the progress, and the print can be moved.',
  maxObjects: 24,
  props: [
    { name: 'value', type: 'number', description: 'Real upload progress, 0 to 1. The picture is as clear as this.' },
    { name: 'children', type: 'ReactNode', description: 'The image, any size. It stays mounted throughout.' },
    { name: 'margin', type: 'number', default: '34', range: [16, 60, 2], description: 'Space between the print and the walls of the tray, in px.' },
    { name: 'liquidColor', type: 'string', default: '"#c22f3f"', description: 'Colour of the liquid, lit by the darkroom lamp.' },
    { name: 'trayColor', type: 'string', default: '"#d9dee8"', description: 'Colour of the tray.' },
    { name: 'paperColor', type: 'string', default: '"#fdfbf4"', description: 'Colour of the photo paper.' },
    { name: 'ripples', type: 'number', default: '1', range: [0, 2, 0.1], description: 'Strength of the ripples.' },
    { name: 'label', type: 'string', default: '"Uploading photo"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<UploadPhotoDevelop value={sent / total}>
  <img src={previewUrl} alt="Lake at dusk" width={220} height={150} />
</UploadPhotoDevelop>`,
  tryIt: 'Grab the print and swish it through the liquid.',
  since: '0.4.0',
}
