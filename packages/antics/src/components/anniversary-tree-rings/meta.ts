import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'anniversary-tree-rings',
  name: 'AnniversaryTreeRings',
  title: 'Membership Tree Rings',
  category: 'wins',
  catalogId: 'M0712',
  description:
    'A "member since" badge drawn as a tree cross-section. On each account anniversary the trunk grows a little and a new ring is drawn around it. Hover a ring to light it up and see which year it stands for.',
  tags: ['anniversary', 'badge', 'profile', 'tree-rings', 'member-since'],
  tech: 'svg',
  interaction: ['hover'],
  reducedMotion: 'New rings appear at once and the trunk changes size without easing. Hovering still shows the year.',
  maxObjects: 30,
  props: [
    { name: 'years', type: 'number', description: 'Completed years, one ring each (up to 30 are drawn). A new ring is drawn in when this goes up.' },
    { name: 'since', type: 'number', default: 'this year - years', description: 'The year the account was opened, used to label the rings.' },
    { name: 'size', type: 'number', default: '96', description: 'Width and height in px.' },
    { name: 'wood', type: 'string', default: '"#dcae76"', description: 'Wood colour.' },
    { name: 'ring', type: 'string', default: '"#7a4a21"', description: 'Ring line colour.' },
    { name: 'bark', type: 'string', default: '"#5a3a20"', description: 'Bark colour.' },
    { name: 'highlight', type: 'string', default: '"#fff6d6"', description: 'Colour of a hovered ring and of a ring while it is being drawn.' },
    ...COMMON_PROPS,
  ],
  usage: `<AnniversaryTreeRings years={user.yearsAsMember} since={user.joinedYear} size={72} />`,
  tryIt: 'Press "One more year" to grow a ring, then run the cursor across the rings to read the years.',
  since: '0.2.0',
}
