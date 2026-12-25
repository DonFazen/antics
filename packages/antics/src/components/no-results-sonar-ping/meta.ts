import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'no-results-sonar-ping',
  name: 'NoResultsSonarPing',
  title: 'Sonar Ping',
  category: 'downtime',
  catalogId: 'M0478',
  description:
    'A search with no results becomes a sonar scope with the query at its centre. Click the scope to send out a ring; your near-match terms are blips that light up as it passes, sitting closer to the centre the fewer letters they differ by. Pressing a blip runs that search.',
  tags: ['search', 'no results', 'suggestions', 'sonar', 'did you mean'],
  tech: 'dom',
  interaction: ['click', 'keys'],
  reducedMotion: 'No rings or flashes. The scope and its blips are shown still and stay clickable.',
  maxObjects: 11,
  props: [
    { name: 'query', type: 'string', description: 'The search that found nothing. Shown at the centre of the scope.' },
    { name: 'terms', type: 'string[]', description: 'Near matches or suggestions you already have (up to 8). Nothing is fetched.' },
    { name: 'onPick', type: '(term: string) => void', description: 'Called with the term when a blip is pressed: run that search.' },
    { name: 'children', type: 'ReactNode', description: 'The "no results" message and the clear-search action. Shown under the scope the whole time.' },
    { name: 'height', type: 'number', default: '190', description: 'Scope height in px.' },
    { name: 'color', type: 'string', default: '"#5eead4"', description: 'Line, blip and label colour.' },
    { name: 'background', type: 'string', default: '"#0b1517"', description: 'Scope background. Pass a pale tint with a dark `color` on light pages.' },
    ...COMMON_PROPS,
  ],
  usage: `<NoResultsSonarPing query={query} terms={nearMatches} onPick={search}>
  <p>No results for “{query}”.</p>
  <button onClick={clearSearch}>Clear search</button>
</NoResultsSonarPing>`,
  tryIt: 'Click anywhere on the scope to ping and watch the blips answer, nearest first. Click a blip to search for it.',
  since: '0.2.0',
}
