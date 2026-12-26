import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'tests-green-stadium-wave',
  name: 'TestsGreenStadiumWave',
  title: 'All-Green Stadium Wave',
  category: 'wins',
  catalogId: 'M0696',
  description:
    'When the whole suite passes, the row of test status dots does a stadium wave from left to right, each dot jumping and landing with a small squash. Click any dot to start a smaller wave from that seat.',
  tags: ['tests', 'ci', 'developer', 'status-dots', 'wave'],
  tech: 'dom',
  interaction: ['click'],
  reducedMotion: 'The dots brighten once together instead of jumping.',
  maxObjects: 80,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The row of status dots, avatars or badges. Each direct child is one seat.' },
    { name: 'trigger', type: 'unknown', description: 'The wave runs left to right each time this value changes (not on mount).' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'medium'", description: 'How high the seats jump: 5, 9 or 14px. On `high` the wave also comes back.' },
    { name: 'height', type: 'number', description: 'How high the seats jump, in px. Overrides the height `intensity` picks.' },
    { name: 'speed', type: 'number', default: '1', description: 'How fast the wave runs.' },
    { name: 'interactive', type: 'boolean', default: 'true', description: 'Let a click on a seat start a small wave from there.' },
    ...COMMON_PROPS,
  ],
  usage: `<TestsGreenStadiumWave trigger={allGreenAt} style={{ gap: 6 }}>
  {tests.map((t) => (
    <StatusDot key={t.id} status={t.status} />
  ))}
</TestsGreenStadiumWave>`,
  tryIt: 'Press "Run tests" and watch the row celebrate when the last one passes, then click any dot for a small wave.',
  since: '0.2.0',
}
